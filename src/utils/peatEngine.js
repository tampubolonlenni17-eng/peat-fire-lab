import Papa from 'papaparse';

export function parseNum(val) {
  if (val === null || val === undefined || String(val).trim() === '') return null;
  const cleaned = String(val).trim().replace(',', '.');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function parseSabangauCSV(csvText) {
  const parsed = Papa.parse(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  return parsed.data.map((row, idx) => ({
    day: parseInt(row['day-'] ?? row['day'] ?? idx + 1, 10),
    temp: parseNum(row['Temperature']),
    wt: parseNum(row['Water Table']),
    sm: parseNum(row['Soil Moisture']),
    rf: parseNum(row['Rainfall']),
  }));
}

// 1. Metode Wajib: Interpolasi Linier
export function imputeLinear(series) {
  const res = [...series];
  const n = res.length;

  for (let i = 0; i < n; i++) {
    if (res[i] === null) {
      let prevIdx = i - 1;
      while (prevIdx >= 0 && res[prevIdx] === null) prevIdx--;

      let nextIdx = i + 1;
      while (nextIdx < n && res[nextIdx] === null) nextIdx++;

      if (prevIdx >= 0 && nextIdx < n) {
        const ratio = (i - prevIdx) / (nextIdx - prevIdx);
        res[i] = res[prevIdx] + ratio * (res[nextIdx] - res[prevIdx]);
      } else if (prevIdx >= 0) {
        res[i] = res[prevIdx];
      } else if (nextIdx < n) {
        res[i] = res[nextIdx];
      } else {
        res[i] = 0;
      }
    }
  }
  return res;
}

// 2. Metode Kedua: Moving Average Dua Arah
export function imputeMovingAverage(series, windowSize = 3) {
  const res = [...series];
  const n = res.length;

  for (let i = 0; i < n; i++) {
    if (res[i] === null) {
      const neighbors = [];
      let step = 1;
      while (neighbors.length < windowSize * 2 && (i - step >= 0 || i + step < n)) {
        if (i - step >= 0 && series[i - step] !== null) neighbors.push(series[i - step]);
        if (i + step < n && series[i + step] !== null) neighbors.push(series[i + step]);
        step++;
      }
      res[i] = neighbors.length > 0
        ? neighbors.reduce((a, b) => a + b, 0) / neighbors.length
        : 0;
    }
  }
  return res;
}

// 3. Metode Ketiga (Lab Eksplorasi): k-NN Temporal IDW
export function imputeKNNTemporal(series, k = 4) {
  const res = [...series];
  const n = res.length;

  for (let i = 0; i < n; i++) {
    if (res[i] === null) {
      const candidates = [];
      for (let j = 0; j < n; j++) {
        if (series[j] !== null) {
          candidates.push({ dist: Math.abs(i - j), val: series[j] });
        }
      }
      candidates.sort((a, b) => a.dist - b.dist);
      const nearest = candidates.slice(0, k);
      const weightSum = nearest.reduce((acc, item) => acc + 1 / item.dist, 0);
      const weightedVal = nearest.reduce((acc, item) => acc + item.val / item.dist, 0);
      res[i] = weightSum > 0 ? weightedVal / weightSum : 0;
    }
  }
  return res;
}

function createSeededRandom(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Evaluasi imputasi dengan menyembunyikan ~10% nilai valid secara acak
export function evaluateImputationMethods(series, seed = 42, windowSize = 3, kNeighbors = 4) {
  const validIndices = [];
  series.forEach((v, idx) => {
    if (v !== null && idx > 0 && idx < series.length - 1) {
      validIndices.push(idx);
    }
  });

  const rand = createSeededRandom(seed);
  const shuffled = [...validIndices].sort(() => rand() - 0.5);
  const maskCount = Math.max(1, Math.round(validIndices.length * 0.1));
  const maskedIndices = shuffled.slice(0, maskCount).sort((a, b) => a - b);

  const maskedSeries = [...series];
  maskedIndices.forEach((idx) => {
    maskedSeries[idx] = null;
  });

  const methods = [
    { id: 'linear', name: 'Interpolasi Linier', data: imputeLinear(maskedSeries) },
    { id: 'ma', name: `Moving Average (w=${windowSize})`, data: imputeMovingAverage(maskedSeries, windowSize) },
    { id: 'knn', name: `k-NN Temporal IDW (k=${kNeighbors})`, data: imputeKNNTemporal(maskedSeries, kNeighbors) },
  ];

  const results = methods.map((m) => {
    let sumSqErr = 0;
    let sumAbsPctErr = 0;
    let validPctCount = 0;

    maskedIndices.forEach((idx) => {
      const actual = series[idx];
      const pred = m.data[idx];
      const err = actual - pred;
      sumSqErr += err * err;

      if (Math.abs(actual) > 1e-6) {
        sumAbsPctErr += Math.abs(err / actual);
        validPctCount++;
      }
    });

    const rmse = Math.sqrt(sumSqErr / maskedIndices.length);
    const mape = validPctCount > 0 ? (sumAbsPctErr / validPctCount) * 100 : null;

    return {
      id: m.id,
      name: m.name,
      rmse,
      mape,
      testedCount: maskedIndices.length,
    };
  });

  const sorted = [...results].sort((a, b) => a.rmse - b.rmse);
  return {
    metrics: results,
    bestMethod: sorted[0],
    maskedIndices,
  };
}

// Proyeksi muka air tanah h = 4 langkah ke depan (Regresi Linier N titik terakhir)
export function forecastLinearRegression(wtSeries, lastN = 14, steps = 4) {
  const n = wtSeries.length;
  const startIdx = Math.max(0, n - lastN);
  const slice = wtSeries.slice(startIdx);

  const m = slice.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;

  for (let i = 0; i < m; i++) {
    const x = i + 1;
    const y = slice[i];
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumX2 += x * x;
  }

  const denominator = m * sumX2 - sumX * sumX;
  const slope = denominator !== 0 ? (m * sumXY - sumX * sumY) / denominator : 0;
  const intercept = (sumY - slope * sumX) / m;

  const forecast = [];
  for (let h = 1; h <= steps; h++) {
    const xFuture = m + h;
    const predWt = intercept + slope * xFuture;
    forecast.push({
      step: h,
      day: n + h,
      wt: predWt,
    });
  }

  return {
    slope,
    intercept,
    lastN: m,
    forecast,
  };
}

// Klasifikasi 4 kelas risiko berbasis ambang -0,4 m (PP No. 57 Tahun 2016)
export function classifyPeatRisk(wt, sm = null, rf = null) {
  if (wt >= -0.4) {
    return {
      level: 'Rendah',
      score: 1,
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      action: 'Pemantauan rutin harian sensor telemetri dan pencatatan log hidrologi.',
    };
  }

  if (wt >= -0.65) {
    return {
      level: 'Sedang',
      score: 2,
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
      action: 'Periksa sekat kanal (canal blocking), pastikan tidak ada kebocoran aliran keluar.',
    };
  }

  const isVeryDrySoil = sm !== null ? sm < 50 : true;
  const hasNoRain = rf !== null ? rf <= 0.001 : true;

  if (wt < -0.9 && isVeryDrySoil && hasNoRain) {
    return {
      level: 'Ekstrem',
      score: 4,
      badgeColor: 'bg-rose-100 text-rose-800 border-rose-300',
      action: 'SIAGA DARURAT: Aktifkan patroli darat intensif, siagakan pompa air/embung, dan larang total aktivitas pembukaan lahan.',
    };
  }

  return {
    level: 'Tinggi',
    score: 3,
    badgeColor: 'bg-orange-100 text-orange-800 border-orange-300',
    action: 'Tingkatkan frekuensi patroli menara pantau, cek kesiapan peralatan pemadam, dan tutup akses rawan.',
  };
}
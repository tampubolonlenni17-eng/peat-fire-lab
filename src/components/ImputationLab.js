'use client';

import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import { Award, Sliders, AlertTriangle, CheckCircle2, Table as TableIcon } from 'lucide-react';
import {
  imputeLinear,
  imputeMovingAverage,
  imputeKNNTemporal,
  evaluateImputationMethods,
} from '../utils/peatEngine';

const VARIABLES = [
  { key: 'wt', label: 'Muka Air Tanah (Water Table)', unit: 'm', refLine: -0.4 },
  { key: 'sm', label: 'Kelembapan Tanah (Soil Moisture)', unit: '%', refLine: null },
  { key: 'temp', label: 'Suhu Permukaan (Temperature)', unit: '°C', refLine: null },
  { key: 'rf', label: 'Curah Hujan (Rainfall)', unit: 'mm/hari', refLine: null },
];

export default function ImputationLab({ rawData }) {
  const [selectedVar, setSelectedVar] = useState('wt');
  const [maWindow, setMaWindow] = useState(3);
  const [knnK, setKnnK] = useState(4);
  const [evalSeed, setEvalSeed] = useState(42);
  const [zoomMissingOnly, setZoomMissingOnly] = useState(false);

  const varMeta = VARIABLES.find((v) => v.key === selectedVar);

  const analysis = useMemo(() => {
    const rawSeries = rawData.map((d) => d[selectedVar]);
    const linearSeries = imputeLinear(rawSeries);
    const maSeries = imputeMovingAverage(rawSeries, maWindow);
    const knnSeries = imputeKNNTemporal(rawSeries, knnK);

    const evaluation = evaluateImputationMethods(rawSeries, evalSeed, maWindow, knnK);

    const missingDays = [];
    const chartData = rawData.map((row, idx) => {
      const isMissing = row[selectedVar] === null;
      if (isMissing) missingDays.push(row.day);

      return {
        day: row.day,
        asli: row[selectedVar],
        titikHilangLinear: isMissing ? Number(linearSeries[idx].toFixed(4)) : null,
        linear: Number(linearSeries[idx].toFixed(4)),
        ma: Number(maSeries[idx].toFixed(4)),
        knn: Number(knnSeries[idx].toFixed(4)),
        isMissing,
      };
    });

    return {
      chartData,
      missingDays,
      evaluation,
    };
  }, [rawData, selectedVar, maWindow, knnK, evalSeed]);

  const displayedChartData = useMemo(() => {
    if (!zoomMissingOnly) return analysis.chartData;
    return analysis.chartData.filter((d) => d.day >= 105 && d.day <= 155);
  }, [analysis.chartData, zoomMissingOnly]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-1 rounded-md">
              <Sliders className="w-3.5 h-3.5" /> Lab Eksplorasi Imputasi (Konsep NIM 4)
            </span>
            <h2 className="text-lg font-bold text-slate-800 mt-1">
              Perbandingan Metode Pengisian Data Kosong &amp; Uji Akurasi 10%
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {VARIABLES.map((v) => (
              <button
                key={v.key}
                onClick={() => setSelectedVar(v.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  selectedVar === v.key
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {v.key.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-slate-50 rounded-lg p-4 border border-slate-200/70 space-y-3">
            <h3 className="text-xs font-bold uppercase text-slate-500">Parameter Eksperimen</h3>
            <div>
              <label className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                <span>Jendela Moving Average (w):</span>
                <span className="font-bold text-teal-700">{maWindow} titik/sisi</span>
              </label>
              <input
                type="range"
                min="1"
                max="7"
                value={maWindow}
                onChange={(e) => setMaWindow(Number(e.target.value))}
                className="w-full accent-teal-600"
              />
            </div>
            <div>
              <label className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                <span>Tetangga k-NN Temporal (k):</span>
                <span className="font-bold text-teal-700">{knnK} titik</span>
              </label>
              <input
                type="range"
                min="2"
                max="10"
                value={knnK}
                onChange={(e) => setKnnK(Number(e.target.value))}
                className="w-full accent-teal-600"
              />
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-slate-600">Seed Acak Masking 10%:</span>
              <button
                onClick={() => setEvalSeed((s) => s + 7)}
                className="text-xs bg-white border border-slate-300 hover:bg-slate-100 px-2.5 py-1 rounded font-medium text-slate-700"
              >
                Acak Ulang Sampel (#{evalSeed})
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 bg-gradient-to-br from-teal-900 to-emerald-900 text-white rounded-lg p-5 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
                  <Award className="w-4 h-4" /> Rekomendasi Metode Terbaik Otomatis
                </div>
                <h3 className="text-xl font-bold mt-1">
                  {analysis.evaluation.bestMethod.name}
                </h3>
                <p className="text-xs text-emerald-100 mt-1">
                  Berdasarkan pengujian menyembunyikan secara acak{' '}
                  <strong>{analysis.evaluation.bestMethod.testedCount} titik valid (~10%)</strong> pada variabel{' '}
                  <strong>{varMeta.label}</strong>, metode ini menghasilkan galat terendah.
                </p>
              </div>
              <div className="text-right shrink-0 bg-white/10 backdrop-blur-sm px-3 py-2 rounded-lg">
                <div className="text-[11px] text-emerald-200">RMSE Terendah</div>
                <div className="text-lg font-mono font-bold">
                  {analysis.evaluation.bestMethod.rmse.toFixed(4)} {varMeta.unit}
                </div>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/20 text-emerald-200">
                    <th className="py-1.5 pr-3">Metode Imputasi</th>
                    <th className="py-1.5 px-3">RMSE ({varMeta.unit})</th>
                    <th className="py-1.5 px-3">MAPE (%)</th>
                    <th className="py-1.5 pl-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {analysis.evaluation.metrics.map((m) => {
                    const isBest = m.id === analysis.evaluation.bestMethod.id;
                    return (
                      <tr key={m.id} className={isBest ? 'bg-white/10 font-semibold' : ''}>
                        <td className="py-2 pr-3">{m.name}</td>
                        <td className="py-2 px-3 font-mono">{m.rmse.toFixed(4)}</td>
                        <td className="py-2 px-3 font-mono">
                          {m.mape !== null ? `${m.mape.toFixed(2)}%` : 'N/A (nilai nol)'}
                        </td>
                        <td className="py-2 pl-3 text-right">
                          {isBest ? (
                            <span className="inline-flex items-center gap-1 bg-emerald-400 text-teal-950 px-2 py-0.5 rounded text-[11px] font-bold">
                              <CheckCircle2 className="w-3 h-3" /> Terbaik
                            </span>
                          ) : (
                            <span className="text-emerald-200/70">Pembanding</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-800">
              Grafik Deret Waktu: {varMeta.label}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Titik hilang alami terdeteksi pada hari ke:{' '}
              <span className="font-semibold text-rose-600">
                {analysis.missingDays.length > 0 ? analysis.missingDays.join(', ') : 'Tidak ada'}
              </span>{' '}
              (ditandai titik merah besar pada grafik).
            </p>
          </div>
          <button
            onClick={() => setZoomMissingOnly(!zoomMissingOnly)}
            className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 font-medium text-slate-700 self-start"
          >
            {zoomMissingOnly ? 'Tampilkan Semua (192 Hari)' : 'Perbesar Area Data Hilang (Hari 105–155)'}
          </button>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={displayedChartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 11 }}
                label={{ value: 'Hari Pengamatan', position: 'insideBottomRight', offset: -2, fontSize: 11 }}
              />
              <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={{ fontSize: '12px', borderRadius: '8px' }}
                labelFormatter={(label) => `Hari ke-${label}`}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />

              {varMeta.refLine !== null && (
                <ReferenceLine
                  y={varMeta.refLine}
                  stroke="#dc2626"
                  strokeDasharray="4 4"
                  label={{ value: 'Ambang Kritis -0.4m', position: 'insideTopRight', fill: '#dc2626', fontSize: 11 }}
                />
              )}

              <Line
                type="monotone"
                dataKey="linear"
                name="Imputasi Linier (Wajib)"
                stroke="#0d9488"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="ma"
                name={`Moving Average (w=${maWindow})`}
                stroke="#f59e0b"
                strokeWidth={1.5}
                strokeDasharray="5 5"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="knn"
                name={`k-NN Temporal (k=${knnK})`}
                stroke="#6366f1"
                strokeWidth={1.5}
                strokeDasharray="3 3"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="asli"
                name="Data Sensor Asli"
                stroke="#1e293b"
                strokeWidth={2}
                connectNulls={false}
                dot={{ r: 1.5, fill: '#1e293b' }}
              />
              <Line
                type="monotone"
                dataKey="titikHilangLinear"
                name="Titik Data Hilang (Hasil Imputasi)"
                stroke="none"
                dot={{ r: 6, fill: '#e11d48', stroke: '#fff', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <TableIcon className="w-4 h-4 text-slate-600" />
            <h3 className="text-base font-bold text-slate-800">
              Tabel Dataset Harian Sabangau (192 Pengamatan)
            </h3>
          </div>
          <span className="text-xs text-slate-500">Baris merah menandai kekosongan sensor</span>
        </div>

        <div className="max-h-72 overflow-y-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-700 sticky top-0">
              <tr>
                <th className="py-2 px-3">Hari</th>
                <th className="py-2 px-3">Suhu (°C)</th>
                <th className="py-2 px-3">Muka Air Tanah (m)</th>
                <th className="py-2 px-3">Kelembapan Tanah (%)</th>
                <th className="py-2 px-3">Curah Hujan</th>
                <th className="py-2 px-3">Status Data</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rawData.map((row) => {
                const hasMissing =
                  row.temp === null || row.wt === null || row.sm === null || row.rf === null;
                return (
                  <tr
                    key={row.day}
                    className={hasMissing ? 'bg-rose-50/80 font-medium' : 'hover:bg-slate-50'}
                  >
                    <td className="py-1.5 px-3 font-mono">{row.day}</td>
                    <td className="py-1.5 px-3 font-mono">
                      {row.temp !== null ? row.temp.toFixed(1) : <span className="text-rose-600 font-bold">NULL</span>}
                    </td>
                    <td className="py-1.5 px-3 font-mono">
                      {row.wt !== null ? row.wt.toFixed(4) : <span className="text-rose-600 font-bold">NULL</span>}
                    </td>
                    <td className="py-1.5 px-3 font-mono">
                      {row.sm !== null ? row.sm.toFixed(2) : <span className="text-rose-600 font-bold">NULL</span>}
                    </td>
                    <td className="py-1.5 px-3 font-mono">
                      {row.rf !== null ? row.rf.toFixed(4) : <span className="text-rose-600 font-bold">NULL</span>}
                    </td>
                    <td className="py-1.5 px-3">
                      {hasMissing ? (
                        <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-100 px-2 py-0.5 rounded text-[11px]">
                          <AlertTriangle className="w-3 h-3" /> Sensor Terputus
                        </span>
                      ) : (
                        <span className="text-emerald-700">Lengkap</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
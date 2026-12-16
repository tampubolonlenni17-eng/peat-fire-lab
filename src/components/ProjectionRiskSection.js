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
  ReferenceLine,
} from 'recharts';
import { TrendingDown, ShieldAlert, Info } from 'lucide-react';
import {
  imputeLinear,
  forecastLinearRegression,
  classifyPeatRisk,
} from '../utils/peatEngine';

export default function ProjectionRiskSection({ rawData }) {
  const [lookbackN, setLookbackN] = useState(14);

  const { smImputed, rfImputed, forecastResult, latestRisk, combinedChart } = useMemo(() => {
    const wtImp = imputeLinear(rawData.map((d) => d.wt));
    const smImp = imputeLinear(rawData.map((d) => d.sm));
    const rfImp = imputeLinear(rawData.map((d) => d.rf));

    const fc = forecastLinearRegression(wtImp, lookbackN, 4);

    const lastIdx = rawData.length - 1;
    const currentRisk = classifyPeatRisk(wtImp[lastIdx], smImp[lastIdx], rfImp[lastIdx]);

    const histStart = Math.max(0, rawData.length - 20);
    const chartRows = [];
    for (let i = histStart; i < rawData.length; i++) {
      chartRows.push({
        day: `H-${rawData[i].day}`,
        historis: Number(wtImp[i].toFixed(4)),
        proyeksi: i === rawData.length - 1 ? Number(wtImp[i].toFixed(4)) : null,
      });
    }
    fc.forecast.forEach((stepItem) => {
      chartRows.push({
        day: `H-${stepItem.day} (+${stepItem.step})`,
        historis: null,
        proyeksi: Number(stepItem.wt.toFixed(4)),
      });
    });

    return {
      wtImputed: wtImp,
      smImputed: smImp,
      rfImputed: rfImp,
      forecastResult: fc,
      latestRisk: currentRisk,
      combinedChart: chartRows,
    };
  }, [rawData, lookbackN]);

  const riskRulesTable = [
    {
      kelas: 'Rendah',
      kriteria: 'WT ≥ -0,40 m',
      makna: 'Muka air berada di atas batas kritis PP No. 57 Tahun 2016; gambut jenuh air.',
      tindakan: 'Pemantauan rutin harian sensor telemetri dan pencatatan log hidrologi.',
      badge: 'bg-emerald-100 text-emerald-800',
    },
    {
      kelas: 'Sedang',
      kriteria: '-0,65 m ≤ WT < -0,40 m',
      makna: 'Penurunan muka air mulai melewati ambang regulasi, lapisan atas mulai mengering.',
      tindakan: 'Periksa sekat kanal (canal blocking), pastikan tidak ada kebocoran aliran keluar.',
      badge: 'bg-amber-100 text-amber-800',
    },
    {
      kelas: 'Tinggi',
      kriteria: '-0,90 m ≤ WT < -0,65 m (atau WT < -0,90 m namun SM ≥ 50% / ada hujan)',
      makna: 'Gambut berada pada kondisi kering dalam dan sangat rentan tersulut api permukaan.',
      tindakan: 'Tingkatkan frekuensi patroli menara pantau, cek kesiapan peralatan pemadam, dan tutup akses rawan.',
      badge: 'bg-orange-100 text-orange-800',
    },
    {
      kelas: 'Ekstrem',
      kriteria: 'WT < -0,90 m DAN Kelembapan Tanah (SM) < 50% DAN Curah Hujan ≤ 0,001',
      makna: 'Kekeringan gambut maksimal; risiko kebakaran bawah permukaan (smoldering) sangat tinggi.',
      tindakan: 'SIAGA DARURAT: Aktifkan patroli darat intensif, siagakan pompa air/embung, dan larang total aktivitas pembukaan lahan.',
      badge: 'bg-rose-100 text-rose-800',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md">
              <TrendingDown className="w-3.5 h-3.5" /> Proyeksi Deret Waktu (h = 4 Langkah)
            </span>
            <h2 className="text-lg font-bold text-slate-800 mt-1">
              Proyeksi Muka Air Tanah dengan Regresi Linier Lokal
            </h2>
          </div>

          <div className="flex items-center gap-3 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
            <label className="text-xs font-medium text-slate-700">
              Basis Regresi (N hari terakhir): <strong>{lookbackN} hari</strong>
            </label>
            <input
              type="range"
              min="5"
              max="30"
              value={lookbackN}
              onChange={(e) => setLookbackN(Number(e.target.value))}
              className="w-28 accent-indigo-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={combinedChart} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <ReferenceLine y={-0.4} stroke="#dc2626" strokeDasharray="4 4" />
                <Line
                  type="monotone"
                  dataKey="historis"
                  name="Muka Air Tanah Historis (m)"
                  stroke="#0f172a"
                  strokeWidth={2}
                  dot={{ r: 2 }}
                />
                <Line
                  type="monotone"
                  dataKey="proyeksi"
                  name="Proyeksi Regresi Linier (h=1..4)"
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  strokeDasharray="5 5"
                  dot={{ r: 5, fill: '#4f46e5' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {forecastResult.forecast.map((item) => {
                const stepRisk = classifyPeatRisk(
                  item.wt,
                  smImputed[smImputed.length - 1],
                  rfImputed[rfImputed.length - 1]
                );
                return (
                  <div
                    key={item.step}
                    className="p-3 rounded-lg border border-slate-200 bg-slate-50"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Hari ke-{item.day}</span>
                      <span className="font-bold text-indigo-700">h = +{item.step}</span>
                    </div>
                    <div className="text-base font-mono font-bold text-slate-900 mt-1">
                      {item.wt.toFixed(4)} m
                    </div>
                    <span
                      className={`inline-block mt-1.5 text-[10px] font-bold px-2 py-0.5 rounded border ${stepRisk.badgeColor}`}
                    >
                      Risiko {stepRisk.level}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-lg text-xs text-slate-700 leading-relaxed">
              <strong className="text-indigo-900 flex items-center gap-1 mb-1">
                <Info className="w-3.5 h-3.5" /> Alasan Pemilihan Metode Regresi Linier Lokal:
              </strong>
              Muka air tanah gambut memiliki inersia hidrologi tinggi (perubahan harian bertahap mengikuti evapotranspirasi dan drainase kanal). Regresi linier pada <strong>{lookbackN} pengamatan terakhir</strong> (kemiringan/slope: <span className="font-mono">{forecastResult.slope.toFixed(5)} m/hari</span>) mampu menangkap arah tren penurunan atau pemulihan terkini secara stabil untuk horizon pendek ($h=4$) tanpa overfitting.
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-700 bg-rose-50 px-2.5 py-1 rounded-md">
              <ShieldAlert className="w-3.5 h-3.5" /> Klasifikasi Risiko Kebakaran Gambut
            </span>
            <h2 className="text-lg font-bold text-slate-800 mt-1">
              Aturan Penentuan Kelas Risiko &amp; Rekomendasi Operasional
            </h2>
          </div>

          <div className={`px-4 py-2.5 rounded-xl border ${latestRisk.badgeColor}`}>
            <div className="text-[11px] uppercase font-semibold opacity-80">
              Status Hari Terakhir (Hari ke-{rawData.length})
            </div>
            <div className="text-lg font-extrabold">Kelas Risiko: {latestRisk.level}</div>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="py-2.5 px-3">Kelas Risiko</th>
                <th className="py-2.5 px-3">Aturan Ambang Parameter</th>
                <th className="py-2.5 px-3">Interpretasi Kondisi Gambut</th>
                <th className="py-2.5 px-3">Rekomendasi Tindakan Lapangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {riskRulesTable.map((r) => (
                <tr key={r.kelas} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-bold">
                    <span className={`px-2.5 py-1 rounded-md ${r.badge}`}>{r.kelas}</span>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-800">{r.kriteria}</td>
                  <td className="py-2.5 px-3 text-slate-600">{r.makna}</td>
                  <td className="py-2.5 px-3 font-medium text-slate-800">{r.tindakan}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
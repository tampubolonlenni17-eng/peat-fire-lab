'use client';

import React, { useState, useEffect } from 'react';
import { Flame, Upload, FlaskConical, LineChart as ChartIcon, BookOpen } from 'lucide-react';
import { parseSabangauCSV } from '../utils/peatEngine';
import ImputationLab from '../components/ImputationLab';
import ProjectionRiskSection from '../components/ProjectionRiskSection';
import MethodologySection from '../components/MethodologySection';

export default function HomePage() {
  const [rawData, setRawData] = useState([]);
  const [datasetName, setDatasetName] = useState('sabangau_sample.csv (192 Hari)');
  const [activeTab, setActiveTab] = useState('lab');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/sabangau_sample.csv')
      .then((res) => {
        if (!res.ok) throw new Error('Gagal memuat file sabangau_sample.csv');
        return res.text();
      })
      .then((text) => {
        const parsed = parseSabangauCSV(text);
        setRawData(parsed);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = parseSabangauCSV(event.target.result);
        if (parsed.length > 0) {
          setRawData(parsed);
          setDatasetName(`${file.name} (${parsed.length} Hari)`);
        }
      } catch {
        alert('Format CSV tidak sesuai. Pastikan kolom mengikuti format sabangau_sample.csv');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-teal-600 rounded-xl shrink-0 mt-0.5">
              <Flame className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight">
                  PeatLab Sabangau — Sistem Peringatan Dini Kebakaran Gambut
                </h1>
                <span className="text-[11px] font-semibold bg-teal-500/20 text-teal-300 border border-teal-500/30 px-2 py-0.5 rounded">
                  NIM H343600284 · Konsep 4
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Lab Perbandingan Imputasi, Proyeksi Muka Air Tanah ($h=4$), dan Klasifikasi Risiko Berbasis PP No. 57/2016
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-center">
            <span className="text-xs bg-slate-800 text-slate-300 px-3 py-1.5 rounded-lg border border-slate-700">
              Dataset: <strong className="text-white">{datasetName}</strong>
            </span>
            <label className="cursor-pointer inline-flex items-center gap-1.5 text-xs bg-teal-600 hover:bg-teal-500 text-white font-medium px-3 py-1.5 rounded-lg transition">
              <Upload className="w-3.5 h-3.5" />
              <span>Unggah CSV</span>
              <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 flex gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('lab')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition whitespace-nowrap ${
              activeTab === 'lab'
                ? 'border-teal-400 text-teal-300'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <FlaskConical className="w-4 h-4" />
            1. Lab Imputasi &amp; Data (W1–W3)
          </button>
          <button
            onClick={() => setActiveTab('risiko')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition whitespace-nowrap ${
              activeTab === 'risiko'
                ? 'border-teal-400 text-teal-300'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <ChartIcon className="w-4 h-4" />
            2. Proyeksi &amp; Klasifikasi Risiko (W4–W5)
          </button>
          <button
            onClick={() => setActiveTab('metodologi')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition whitespace-nowrap ${
              activeTab === 'metodologi'
                ? 'border-teal-400 text-teal-300'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            3. Metodologi &amp; Keterbatasan (W6)
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {loading && (
          <div className="bg-white rounded-xl p-8 text-center text-sm text-slate-600">
            Memuat dan memproses dataset harian gambut Sabangau...
          </div>
        )}

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-4 text-sm">
            Terjadi kesalahan: {error}
          </div>
        )}

        {!loading && !error && rawData.length > 0 && (
          <>
            {activeTab === 'lab' && <ImputationLab rawData={rawData} />}
            {activeTab === 'risiko' && <ProjectionRiskSection rawData={rawData} />}
            {activeTab === 'metodologi' && <MethodologySection />}
          </>
        )}
      </main>
    </div>
  );
}
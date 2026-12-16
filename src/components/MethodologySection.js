import React from 'react';
import { BookOpen, AlertOctagon } from 'lucide-react';

export default function MethodologySection() {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5">
      <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
        <BookOpen className="w-5 h-5 text-teal-700" />
        <h2 className="text-lg font-bold text-slate-800">
          Metodologi, Rujukan Keilmuan, dan Keterbatasan Sistem
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-700 leading-relaxed">
        <div className="space-y-3">
          <h3 className="font-bold text-slate-900">1. Sumber Data &amp; Arsitektur Pemrosesan</h3>
          <p>
            Dataset yang dianalisis berasal dari 192 pengamatan harian hidrologi dan mikrometeorologi lahan gambut tropis Sabangau, Kalimantan Tengah (<code>sabangau_sample.csv</code>), yang mencakup variabel suhu permukaan (<em>Temperature</em>), tinggi muka air tanah (<em>Water Table</em>), kelembapan tanah (<em>Soil Moisture</em>), dan curah hujan (<em>Rainfall</em>). Seluruh proses pembersihan data, imputasi, evaluasi akurasi, hingga proyeksi dijalankan secara lokal di sisi peramban (<em>client-side</em>) tanpa basis data eksternal.
          </p>

          <h3 className="font-bold text-slate-900">2. Metode Imputasi &amp; Evaluasi Akurasi</h3>
          <p>
            Alur pemrosesan mengadaptasi kerangka kerja paket <code>peatfr</code> (Mahdiyasa et al., 2025; Taufik et al., 2022) dan konsep deret waktu dalam modul Syam&apos;ani (2025). Kekosongan sensor diatasi menggunakan <strong>Interpolasi Linier</strong> sebagai metode dasar, dibandingkan dengan <strong>Moving Average</strong> dua arah dan <strong>k-NN Temporal</strong> berbasis pembobotan jarak terbalik (IDW). Akurasi dievaluasi secara otomatis melalui simulasi penghapusan acak 10% data valid menggunakan metrik <em>Root Mean Square Error</em> (RMSE) dan <em>Mean Absolute Percentage Error</em> (MAPE).
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="font-bold text-slate-900">3. Asumsi Proyeksi &amp; Klasifikasi Risiko</h3>
          <p>
            Proyeksi muka air tanah empat hari ke depan ($h = 4$) menggunakan regresi linier lokal dari jendela pengamatan terakhir dengan asumsi laju perubahan hidrologi jangka pendek bersifat linier. Penentuan empat kelas risiko kebakaran mengacu pada baku mutu kerusakan ekosistem gambut dalam <strong>PP No. 57 Tahun 2016</strong> yang menetapkan batas kritis muka air tanah pada kedalaman <strong>&minus;0,4 meter</strong> di bawah permukaan tanah, dikombinasikan dengan ambang kelembapan tanah dan curah hujan.
          </p>

          <div className="p-4 rounded-lg bg-amber-50 border border-amber-300 text-amber-950">
            <div className="flex items-center gap-2 font-bold text-amber-900 mb-1">
              <AlertOctagon className="w-4 h-4 text-amber-600 shrink-0" />
              Pernyataan Keterbatasan &amp; Penyangkalan (Disclaimer)
            </div>
            <p className="text-xs leading-relaxed">
              Aplikasi web ini dikembangkan khusus untuk keperluan evaluasi akademik pada mata kuliah Sistem Informasi Kehutanan dan <strong>bukan merupakan sistem peringatan dini kebakaran hutan dan lahan (Karhutla) resmi</strong>. Model regresi linier sederhana tidak memperhitungkan anomali cuaca ekstrem mendadak, arah angin, maupun tutupan bahan bakar lapangan. Keputusan operasional pemadaman di lapangan tetap harus mengacu pada sistem resmi BMKG, BRGM, dan KLHK.
            </p>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 text-xs text-slate-500">
        <strong>Daftar Pustaka &amp; Pustaka Kode:</strong> Mahdiyasa et al. (2025), <em>Ecological Informatics</em>; Taufik et al. (2022), <em>Agricultural and Forest Meteorology</em>; Syam&apos;ani (2025), <em>Pemrosesan Citra Penginderaan Jauh Berbasis Python dan Google Earth Engine Vol. 1</em> (ULM Press); PP No. 57 Tahun 2016; Next.js, Tailwind CSS, PapaParse, Recharts, dan Lucide Icons.
      </div>
    </div>
  );
}
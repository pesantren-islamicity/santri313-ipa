export interface GlossaryEntry {
  id: string;
  term: string;
  subject: 'biologi' | 'kimia' | 'fisika';
  symbolOrUnit: string;
  shortDefinition: string;
  example: string;
  relatedTerms: string[];
}

export const SCIENCE_GLOSSARY: GlossaryEntry[] = [
  {
    id: 'bio-alel',
    term: 'Alel',
    subject: 'biologi',
    symbolOrUnit: 'Genotipe: AA, Aa, aa',
    shortDefinition:
      'Variasi atau bentuk alternatif dari suatu gen yang menempati lokus yang sama pada kromosom homolog.',
    example:
      'Pada tanaman kacang kapri Mendel, alel T menentukan batang tinggi (dominan) sedangkan alel t menentukan batang pendek (resesif).',
    relatedTerms: ['Meiosis', 'Homeostasis'],
  },
  {
    id: 'bio-enzim',
    term: 'Enzim',
    subject: 'biologi',
    symbolOrUnit: 'Biokatalisator · Suhu opt. ~37 °C',
    shortDefinition:
      'Biokatalisator berbahan dasar protein yang mempercepat laju reaksi biokimia di dalam sel tanpa ikut habis bereaksi dengan menurunkan energi aktivasi.',
    example:
      'Enzim amilase pada air liur memecah pati (amilum) menjadi maltosa, sedangkan enzim RuBisCO memfiksasi CO₂ pada fotosintesis.',
    relatedTerms: ['Katalis', 'Kloroplas', 'Homeostasis'],
  },
  {
    id: 'bio-homeostasis',
    term: 'Homeostasis',
    subject: 'biologi',
    symbolOrUnit: 'pH darah ~7,35–7,45 · Suhu ~37 °C',
    shortDefinition:
      'Kemampuan sistem biologis mempertahankan kestabilan kondisi lingkungan internal tubuh meskipun terjadi perubahan di lingkungan luar.',
    example:
      'Saat cuaca panas, kelenjar keringat aktif mengeluarkan keringat agar suhu tubuh tetap stabil di kisaran 37 °C.',
    relatedTerms: ['Osmosis', 'Enzim'],
  },
  {
    id: 'bio-kloroplas',
    term: 'Kloroplas',
    subject: 'biologi',
    symbolOrUnit: 'Organel · Tilakoid & Stroma',
    shortDefinition:
      'Organel khas sel tumbuhan dan alga yang mengandung pigmen klorofil untuk menangkap energi cahaya matahari dan melangsungkan fotosintesis.',
    example:
      'Sel palisade pada daun memiliki kepadatan kloroplas tertinggi guna mengoptimalkan produksi glukosa di siang hari.',
    relatedTerms: ['Stomata', 'Transpirasi', 'Enzim'],
  },
  {
    id: 'bio-meiosis',
    term: 'Meiosis',
    subject: 'biologi',
    symbolOrUnit: '2n (diploid) → 4 sel n (haploid)',
    shortDefinition:
      'Pembelahan sel reduksi yang menghasilkan empat sel gamet haploid dengan variasi genetik baru melalui pindah silang (crossing over).',
    example:
      'Pembentukan sel serbuk sari dan bakal biji pada bunga berlangsung melalui pembelahan meiosis.',
    relatedTerms: ['Alel', 'Mitokondria'],
  },
  {
    id: 'bio-mitokondria',
    term: 'Mitokondria',
    subject: 'biologi',
    symbolOrUnit: 'ATP · C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O',
    shortDefinition:
      'Organel bermembran ganda pada sel eukariotik yang berperan sebagai pusat respirasi seluler aerob untuk menghasilkan molekul energi ATP.',
    example:
      'Sel otot jantung memiliki jumlah mitokondria yang sangat banyak karena membutuhkan pasokan ATP terus-menerus.',
    relatedTerms: ['Enzim', 'Osmosis'],
  },
  {
    id: 'bio-osmosis',
    term: 'Osmosis',
    subject: 'biologi',
    symbolOrUnit: 'Potensial air (Ψ) tinggi → rendah',
    shortDefinition:
      'Perpindahan molekul pelarut (air) melalui membran selektif permeabel dari larutan berkonsentrasi zat terlarut rendah (hipotonik) ke tinggi (hipertonik).',
    example:
      'Rambut akar tumbuhan menyerap air tanah secara osmosis karena cairan vakuola sel akar lebih pekat dibandingkan air tanah.',
    relatedTerms: ['Transpirasi', 'Homeostasis'],
  },
  {
    id: 'bio-stomata',
    term: 'Stomata',
    subject: 'biologi',
    symbolOrUnit: 'Sel penjaga · Pertukaran CO₂ & O₂',
    shortDefinition:
      'Celah mikroskopis pada epidermis daun yang diapit oleh sepasang sel penjaga untuk mengatur masuknya CO₂ serta keluarnya O₂ dan uap air.',
    example:
      'Pada siang hari sel penjaga menyerap air dan menggembung sehingga stomata terbuka untuk fotosintesis.',
    relatedTerms: ['Kloroplas', 'Transpirasi'],
  },
  {
    id: 'bio-transpirasi',
    term: 'Transpirasi',
    subject: 'biologi',
    symbolOrUnit: 'mmol H₂O / m²·s',
    shortDefinition:
      'Proses penguapan air dari bagian tumbuhan (terutama melalui stomata daun) yang menciptakan daya isap daun untuk menarik air naik lewat xilem.',
    example:
      'Pada siang hari yang hangat dan berangin, laju transpirasi meningkat sehingga aliran air dari akar ke tajuk daun lebih cepat.',
    relatedTerms: ['Stomata', 'Osmosis', 'Kloroplas'],
  },
  {
    id: 'kim-elektrolit',
    term: 'Elektrolit',
    subject: 'kimia',
    symbolOrUnit: 'Ion bebas (Na⁺, Cl⁻, H⁺, OH⁻)',
    shortDefinition:
      'Zat yang apabila dilarutkan dalam air atau dilelehkan dapat terurai menjadi ion-ion bermuatan bebas sehingga mampu menghantarkan arus listrik.',
    example:
      'Larutan garam dapur (NaCl) dan asam klorida (HCl) merupakan elektrolit kuat yang menyalakan lampu uji dengan terang.',
    relatedTerms: ['pH & pOH', 'Ikatan Kovalen'],
  },
  {
    id: 'kim-entalpi',
    term: 'Entalpi (ΔH)',
    subject: 'kimia',
    symbolOrUnit: 'ΔH = H_produk − H_reaktan (kJ/mol)',
    shortDefinition:
      'Besaran termodinamika yang menyatakan jumlah energi kalor suatu sistem pada tekanan tetap; ΔH bernilai negatif pada reaksi eksoterm dan positif pada endoterm.',
    example:
      'Pembakaran gas metana melepaskan kalor ke lingkungan sehingga bernilai eksoterm (ΔH = −890 kJ/mol).',
    relatedTerms: ['Entropi', 'Stoikiometri'],
  },
  {
    id: 'kim-ikatan-kovalen',
    term: 'Ikatan Kovalen',
    subject: 'kimia',
    symbolOrUnit: 'Pemakaian bersama pasangan e⁻',
    shortDefinition:
      'Ikatan kimia yang terbentuk akibat penggunaan pasangan elektron bersama antara dua atom nonlogam untuk mencapai konfigurasi elektron stabil.',
    example:
      'Molekul air (H₂O) terbentuk dari dua ikatan kovalen tunggal antara satu atom oksigen dan dua atom hidrogen.',
    relatedTerms: ['Elektrolit', 'Isotop'],
  },
  {
    id: 'kim-isotop',
    term: 'Isotop',
    subject: 'kimia',
    symbolOrUnit: 'Nomor atom (Z) sama · Massa (A) beda',
    shortDefinition:
      'Atom-atom dari unsur kimia yang sama (memiliki jumlah proton identik) tetapi memiliki jumlah neutron yang berbeda sehingga nomor massanya berlainan.',
    example:
      'Karbon-12 (¹²C) dan Karbon-14 (¹⁴C) sama-sama memiliki 6 proton, namun ¹⁴C memiliki 8 neutron dan dimanfaatkan untuk penanggalan fosil.',
    relatedTerms: ['Mol', 'Ikatan Kovalen'],
  },
  {
    id: 'kim-katalis',
    term: 'Katalis',
    subject: 'kimia',
    symbolOrUnit: 'Menurunkan Eₐ · Tidak ikut habis',
    shortDefinition:
      'Zat yang mempercepat laju reaksi kimia dengan menyediakan jalur reaksi alternatif berenergi aktivasi lebih rendah tanpa mengalami perubahan permanen.',
    example:
      'Besi (Fe) digunakan sebagai katalis pada proses Haber-Bosch untuk mempercepat sintesis amonia (NH₃).',
    relatedTerms: ['Enzim', 'Entalpi (ΔH)'],
  },
  {
    id: 'kim-mol',
    term: 'Mol',
    subject: 'kimia',
    symbolOrUnit: '1 mol = 6,022 × 10²³ partikel',
    shortDefinition:
      'Satuan SI untuk jumlah zat yang mengandung tepat 6,022 × 10²³ entitas dasar (atom, molekul, atau ion), dikenal sebagai tetapan Avogadro.',
    example:
      'Satu mol air (H₂O) memiliki massa molar sebesar 18 gram dan mengandung 6,022 × 10²³ molekul air.',
    relatedTerms: ['Stoikiometri', 'pH & pOH'],
  },
  {
    id: 'kim-redoks',
    term: 'Oksidasi & Reduksi',
    subject: 'kimia',
    symbolOrUnit: 'Biloks ↑ (Oksidasi) · Biloks ↓ (Reduksi)',
    shortDefinition:
      'Reaksi serah-terima elektron di mana oksidasi berarti pelepasan elektron (kenaikan bilangan oksidasi) dan reduksi berarti penangkapan elektron (penurunan bilangan oksidasi).',
    example:
      'Perkaratan besi dan kerja baterai sel volta keduanya digerakkan oleh reaksi redoks.',
    relatedTerms: ['Elektrolit', 'Stoikiometri'],
  },
  {
    id: 'kim-ph',
    term: 'pH & pOH',
    subject: 'kimia',
    symbolOrUnit: 'pH = −log[H⁺] · Skala 0–14',
    shortDefinition:
      'Ukuran logaritmik tingkat keasaman atau kebasaan larutan; pada 25 °C larutan asam memiliki pH < 7, netral pH = 7, dan basa pH > 7.',
    example:
      'Larutan HCl 0,01 M mempunyai [H⁺] = 10⁻² M sehingga nilai pH-nya adalah 2.',
    relatedTerms: ['Elektrolit', 'Mol'],
  },
  {
    id: 'kim-stoikiometri',
    term: 'Stoikiometri',
    subject: 'kimia',
    symbolOrUnit: 'Perbandingan koefisien = rasio mol',
    shortDefinition:
      'Cabang kimia kuantitatif yang menghitung hubungan massa, volume, dan jumlah mol antara reaktan dan produk berdasarkan hukum kekekalan massa.',
    example:
      'Pada reaksi 2H₂ + O₂ → 2H₂O, dibutuhkan tepat 2 mol gas hidrogen untuk bereaksi habis dengan 1 mol gas oksigen.',
    relatedTerms: ['Mol', 'Entalpi (ΔH)'],
  },
  {
    id: 'fis-energi-mekanik',
    term: 'Energi Mekanik',
    subject: 'fisika',
    symbolOrUnit: 'Eₘ = ½ m·v² + m·g·h (Joule)',
    shortDefinition:
      'Jumlah total energi kinetik (akibat gerak) dan energi potensial (akibat posisi/ketinggian) suatu benda yang nilainya kekal bila gaya non-konservatif diabaikan.',
    example:
      'Saat buah kelapa jatuh dari pohon, energi potensialnya berubah menjadi energi kinetik dengan jumlah total tetap.',
    relatedTerms: ['Momentum & Impuls', 'Inersia'],
  },
  {
    id: 'fis-entropi',
    term: 'Entropi',
    subject: 'fisika',
    symbolOrUnit: 'ΔS ≥ 0 (J/K)',
    shortDefinition:
      'Besaran termodinamika yang mengukur tingkat ketidakteraturan energi dalam suatu sistem; pada proses spontan di alam semesta, total entropi selalu bertambah.',
    example:
      'Es batu yang mencair di suhu ruang mengalami peningkatan entropi karena molekul air bergerak lebih bebas dibanding struktur kristalnya.',
    relatedTerms: ['Entalpi (ΔH)', 'Energi Mekanik'],
  },
  {
    id: 'fis-frekuensi',
    term: 'Frekuensi & Periode',
    subject: 'fisika',
    symbolOrUnit: 'f = 1/T (Hz) · v = λ·f',
    shortDefinition:
      'Frekuensi adalah banyaknya getaran atau siklus gelombang per detik (Hertz), sedangkan periode adalah waktu yang diperlukan untuk menyelesaikan satu siklus penuh.',
    example:
      'Ayunan bandul yang bergetar 2 kali setiap detik memiliki frekuensi 2 Hz dan periode 0,5 sekon.',
    relatedTerms: ['Pembiasan Cahaya', 'Induksi Elektromagnetik'],
  },
  {
    id: 'fis-hukum-ohm',
    term: 'Hukum Ohm',
    subject: 'fisika',
    symbolOrUnit: 'V = I · R (Volt = Ampere · Ohm)',
    shortDefinition:
      'Hukum kelistrikan yang menyatakan bahwa kuat arus listrik pada penghantar ohmik berbanding lurus dengan beda potensial dan berbanding terbalik dengan hambatannya.',
    example:
      'Sebuah resistor 6 Ω yang diberi tegangan baterai 12 V akan dialiri arus listrik sebesar I = 12 / 6 = 2 A.',
    relatedTerms: ['Induksi Elektromagnetik', 'Elektrolit'],
  },
  {
    id: 'fis-induksi-em',
    term: 'Induksi Elektromagnetik',
    subject: 'fisika',
    symbolOrUnit: 'ε = −N · (ΔΦ / Δt) (Volt)',
    shortDefinition:
      'Timbulnya gaya gerak listrik (GGL) induksi pada suatu penghantar atau kumparan akibat perubahan fluks magnetik yang menembusnya seiring waktu.',
    example:
      'Generator listrik di pembangkit energi bekerja dengan memutar kumparan di dalam medan magnet untuk menghasilkan arus bolak-balik.',
    relatedTerms: ['Hukum Ohm', 'Frekuensi & Periode'],
  },
  {
    id: 'fis-inersia',
    term: 'Inersia (Kelembaman)',
    subject: 'fisika',
    symbolOrUnit: 'ΣF = 0 (Hukum I Newton)',
    shortDefinition:
      'Kecenderungan alami benda untuk mempertahankan keadaan geraknya—tetap diam atau terus bergerak lurus beraturan—kecuali ada gaya resultan luar yang memengaruhinya.',
    example:
      'Penumpang terdorong ke depan saat bus direm mendadak karena tubuh berusaha mempertahankan kecepatan geraknya.',
    relatedTerms: ['Momentum & Impuls', 'Energi Mekanik'],
  },
  {
    id: 'fis-momentum',
    term: 'Momentum & Impuls',
    subject: 'fisika',
    symbolOrUnit: 'p = m·v (kg·m/s) · I = F·Δt = Δp',
    shortDefinition:
      'Momentum adalah ukuran kesukaran menghentikan benda bergerak (hasil kali massa dan kecepatan), sedangkan impuls adalah gaya sesaat yang mengubah momentum tersebut.',
    example:
      'Helm dan bantalan pengaman memperpanjang waktu tumbukan (Δt) sehingga gaya benturan (F) yang diterima kepala menjadi jauh lebih kecil.',
    relatedTerms: ['Inersia (Kelembaman)', 'Energi Mekanik'],
  },
  {
    id: 'fis-pembiasan',
    term: 'Pembiasan Cahaya',
    subject: 'fisika',
    symbolOrUnit: 'n₁ · sin θ₁ = n₂ · sin θ₂',
    shortDefinition:
      'Pembelokan arah rambat gelombang cahaya ketika melintasi batas dua medium berbeda kerapatan optik akibat perubahan kecepatan rambat cahaya.',
    example:
      'Sedotan di dalam gelas berisi air tampak seakan patah akibat cahaya dari air dibiaskan menjauhi garis normal saat keluar ke udara.',
    relatedTerms: ['Frekuensi & Periode'],
  },
  {
    id: 'fis-tekanan-hidrostatis',
    term: 'Tekanan Hidrostatis',
    subject: 'fisika',
    symbolOrUnit: 'Pₕ = ρ · g · h (Pascal / N/m²)',
    shortDefinition:
      'Tekanan yang diberikan oleh fluida diam akibat berat kolom zat cair di atas titik ukur, yang bergantung pada massa jenis fluida, gravitasi, dan kedalaman.',
    example:
      'Dinding bendungan air selalu dibangun jauh lebih tebal di bagian dasar daripada bagian atas untuk menahan tekanan hidrostatis yang lebih besar.',
    relatedTerms: ['Energi Mekanik', 'Osmosis'],
  },
];

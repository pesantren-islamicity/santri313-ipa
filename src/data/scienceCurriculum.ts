export type SubjectId = 'semua' | 'biologi' | 'kimia' | 'fisika';
export type EducationLevel = 'smp' | 'sma' | 'olimpiade';
export type TutorMode = 'konsep' | 'bedah_soal' | 'analogi' | 'tadabbur';

export interface ScienceTopic {
  id: string;
  subject: 'biologi' | 'kimia' | 'fisika';
  level: EducationLevel;
  title: string;
  formulaOrPrinciple: string;
  summary: string;
  keyPoints: string[];
  realWorldExample: string;
  samplePrompt: string;
}

export interface QuizQuestion {
  subject: 'Biologi' | 'Kimia' | 'Fisika' | string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const QUICK_PROMPTS: Array<{
  subject: Exclude<SubjectId, 'semua'>;
  label: string;
  prompt: string;
}> = [
  {
    subject: 'biologi',
    label: 'Transpor Xilem vs Floem',
    prompt:
      'Jelaskan perbedaan mekanisme transpor air pada xilem dan transpor sukrosa pada floem tumbuhan, serta bagaimana tekanan turgor dan transpirasi memengaruhi keduanya.',
  },
  {
    subject: 'kimia',
    label: 'Hitungan pH & Titrasi Asam-Basa',
    prompt:
      'Jika 25 mL larutan HCl 0,1 M direaksikan dengan 15 mL larutan NaOH 0,1 M, berapa pH larutan yang terbentuk? Jelaskan langkah demi langkah dengan reaksi setara.',
  },
  {
    subject: 'fisika',
    label: 'Gerak Parabola & Energi Mekanik',
    prompt:
      'Sebuah bola dilempar dengan kecepatan awal 20 m/s pada sudut elevasi 30° (g = 10 m/s²). Hitung tinggi maksimum, waktu mencapai puncak, dan jarak mendatar terjauhnya!',
  },
  {
    subject: 'biologi',
    label: 'Respirasi Sel & Siklus Krebs',
    prompt:
      'Mengapa respirasi aerob menghasilkan jauh lebih banyak ATP dibandingkan fermentasi anaerob? Jelaskan peran glikolisis, siklus Krebs, dan rantai transpor elektron di mitokondria.',
  },
  {
    subject: 'kimia',
    label: 'Ikatan Kovalen Polar vs Nonpolar',
    prompt:
      'Mengapa molekul air (H₂O) bersifat polar sedangkan karbon dioksida (CO₂) bersifat nonpolar meskipun keduanya memiliki ikatan kovalen antaratom berbeda?',
  },
  {
    subject: 'fisika',
    label: 'Hukum Ohm & Rangkaian Seri-Paralel',
    prompt:
      'Tiga buah resistor masing-masing 6 Ω, 12 Ω, dan 4 Ω disusun paralel lalu dihubungkan ke baterai 12 V. Berapa hambatan total dan kuat arus pada masing-masing resistor?',
  },
];

export const SCIENCE_TOPICS: ScienceTopic[] = [
  {
    id: 'bio-fotosintesis',
    subject: 'biologi',
    level: 'sma',
    title: 'Fotosintesis: Reaksi Terang & Siklus Calvin',
    formulaOrPrinciple: '6CO₂ + 6H₂O + Cahaya → C₆H₁₂O₆ + 6O₂',
    summary:
      'Proses anabolisme pada kloroplas tumbuhan untuk mengubah energi foton cahaya matahari menjadi energi kimia glukosa melalui reaksi terang di tilakoid dan siklus Calvin di stroma.',
    keyPoints: [
      'Reaksi terang menghasilkan ATP, NADPH, dan gas O₂ dari fotolisis air.',
      'Siklus Calvin memfiksasi CO₂ oleh enzim RuBisCO menjadi gliseraldehida-3-fosfat (G3P).',
      'Faktor pembatas utama: intensitas cahaya, konsentrasi CO₂, suhu optimum enzim, dan ketersediaan air.',
    ],
    realWorldExample:
      'Pengaturan pembukaan stomata daun pada pagi hingga siang hari untuk menyeimbangkan masuknya CO₂ dan laju transpirasi.',
    samplePrompt:
      'Jelaskan hubungan langsung antara produk reaksi terang di membran tilakoid dengan siklus Calvin di stroma kloroplas.',
  },
  {
    id: 'bio-genetika-mendel',
    subject: 'biologi',
    level: 'sma',
    title: 'Hukum Pewarisan Sifat Mendel',
    formulaOrPrinciple: 'Rasio Fenotipe Dihibrid F₂ = 9 : 3 : 3 : 1',
    summary:
      'Prinsip segregasi bebas alel pada pembentukan gamet (Hukum I Mendel) dan pengelompokan gen secara independen pada persilangan dua sifat beda (Hukum II Mendel).',
    keyPoints: [
      'Monohibrid heterozigot (Aa × Aa) menghasilkan rasio genotipe 1 AA : 2 Aa : 1 aa.',
      'Alel dominan menutupi ekspresi alel resesif pada individu heterozigot.',
      'Uji silang (test cross) dilakukan dengan menyilangkan individu uji dengan homozigot resesif.',
    ],
    realWorldExample:
      'Pemuliaan bibit padi unggul tahan hama dan berumur pendek melalui persilangan terarah.',
    samplePrompt:
      'Berikan contoh soal persilangan dihibrid lengkap dengan diagram Punnett dan perhitungan rasio fenotipenya.',
  },
  {
    id: 'bio-sistem-sirkulasi',
    subject: 'biologi',
    level: 'smp',
    title: 'Sistem Peredaran Darah & Efek Bohr',
    formulaOrPrinciple: 'Hb(O₂)₄ + H⁺ ⇌ HbH⁺ + 4O₂',
    summary:
      'Jantung memompa darah kaya O₂ ke jaringan tubuh melalui sirkulasi sistemik dan darah kaya CO₂ menuju alveolus paru-paru melalui sirkulasi pulmonal.',
    keyPoints: [
      'Arteri membawa darah keluar dari jantung bertekanan tinggi; vena memiliki katup searah kembali ke jantung.',
      'Peningkatan CO₂ dan penurunan pH di otot aktif menurunkan afinitas hemoglobin terhadap O₂ (Efek Bohr).',
      'Komponen darah meliputi eritrosit (transpor O₂), leukosit (imunitas), trombosit (pembekuan), dan plasma.',
    ],
    realWorldExample:
      'Saat santri berolahraga lari, otot melepaskan CO₂ lebih tinggi sehingga hemoglobin melepas oksigen lebih cepat ke jaringan otot.',
    samplePrompt:
      'Mengapa penurunan pH darah di jaringan otot aktif membantu pelepasan oksigen dari hemoglobin?',
  },
  {
    id: 'kim-asam-basa',
    subject: 'kimia',
    level: 'sma',
    title: 'Kesetimbangan Ion, pH & Titrasi Asam-Basa',
    formulaOrPrinciple: 'pH = −log[H⁺]  |  pH + pOH = 14 (pada 25 °C)',
    summary:
      'Teori Brønsted-Lowry mendefinisikan asam sebagai donor proton (H⁺) dan basa sebagai akseptor proton. Reaksi asam kuat dan basa kuat menghasilkan garam netral dan air.',
    keyPoints: [
      'Asam kuat terionisasi sempurna: [H⁺] = a × Mₐ.',
      'Pada titik ekuivalen titrasi, mol H⁺ dari asam tepat sama dengan mol OH⁻ dari basa.',
      'Larutan penyangga (buffer) mempertahankan pH ketika ditambah sedikit asam, basa, atau pengenceran.',
    ],
    realWorldExample:
      'Penentuan kadar asam asetat dalam cuka dapur dengan titrasi NaOH menggunakan indikator fenolftalein.',
    samplePrompt:
      'Jelaskan perbedaan kurva titrasi antara asam kuat dengan basa kuat dibandingkan asam lemah dengan basa kuat.',
  },
  {
    id: 'kim-stoikiometri',
    subject: 'kimia',
    level: 'sma',
    title: 'Konsep Mol & Stoikiometri Reaksi',
    formulaOrPrinciple: 'n = m / Mr = V_STP / 22,4 = N / (6,02 × 10²³)',
    summary:
      'Stoikiometri menghubungkan jumlah partikel, massa zat, volume gas, dan molaritas larutan melalui perbandingan koefisien reaksi kimia yang setara.',
    keyPoints: [
      'Pereaksi pembatas adalah reaktan yang habis lebih dahulu dan menentukan jumlah maksimum produk.',
      'Tetapan Avogadro L = 6,022 × 10²³ partikel/mol.',
      'Pada keadaan standar STP (0 °C, 1 atm), 1 mol gas ideal menempati volume 22,4 liter.',
    ],
    realWorldExample:
      'Perhitungan massa kapur (CaCO₃) yang dibutuhkan untuk menetralkan limbah asam di laboratorium.',
    samplePrompt:
      'Bagaimana cara menentukan pereaksi pembatas jika diketahui massa dua reaktan yang berbeda?',
  },
  {
    id: 'kim-struktur-atom',
    subject: 'kimia',
    level: 'smp',
    title: 'Struktur Atom, Konfigurasi Elektron & Ikatan',
    formulaOrPrinciple: 'Z = jumlah proton  |  A = proton + neutron',
    summary:
      'Atom terdiri dari inti bermuatan positif (proton & neutron) yang dikelilingi elektron pada kulit atau orbital. Elektron valensi menentukan kecenderungan membentuk ikatan ion atau kovalen.',
    keyPoints: [
      'Ikatan ion terjadi melalui serah-terima elektron antara logam dan nonlogam (misal NaCl).',
      'Ikatan kovalen terbentuk melalui pemakaian pasangan elektron bersama antaratom nonlogam.',
      'Kaidah oktet mendorong atom mencapai kestabilan 8 elektron di kulit terluar.',
    ],
    realWorldExample:
      'Garam dapur (NaCl) berbentuk kristal keras bertitik leleh tinggi karena tarikan elektrostatik ion Na⁺ dan Cl⁻.',
    samplePrompt:
      'Bandingkan sifat fisik senyawa berikatan ion dengan senyawa berikatan kovalen beserta penyebab mikroskopisnya.',
  },
  {
    id: 'fis-kinematika-parabola',
    subject: 'fisika',
    level: 'sma',
    title: 'Gerak Parabola & Kekekalan Energi Mekanik',
    formulaOrPrinciple: 'x = (v₀ cos θ)·t  |  y = (v₀ sin θ)·t − ½ g·t²',
    summary:
      'Gerak dua dimensi di bawah pengaruh gravitasi seragam merupakan perpaduan GLB pada sumbu horizontal (x) dan GLBB pada sumbu vertikal (y).',
    keyPoints: [
      'Kecepatan horizontal vₓ = v₀ cos θ bernilai konstan selama di udara (gesekan udara diabaikan).',
      'Pada titik tertinggi, komponen kecepatan vertikal vᵧ = 0.',
      'Sudut elevasi 45° menghasilkan jangkauan horizontal maksimum pada bidang datar.',
    ],
    realWorldExample:
      'Lintasan air mancur, lemparan bola basket, dan perhitungan lintasan peluncuran satelit awal.',
    samplePrompt:
      'Buktikan secara matematis mengapa sudut elevasi 45° memberikan jarak terjauh pada gerak parabola di bidang datar.',
  },
  {
    id: 'fis-listrik-dinamis',
    subject: 'fisika',
    level: 'smp',
    title: 'Hukum Ohm, Daya Listrik & Rangkaian',
    formulaOrPrinciple: 'V = I · R  |  P = V · I = I² · R',
    summary:
      'Kuat arus listrik (I) yang mengalir pada penghantar sebanding dengan beda potensial (V) dan berbanding terbalik dengan hambatan listrik (R).',
    keyPoints: [
      'Rangkaian seri memiliki arus sama besar (I₁ = I₂), hambatan total R_s = R₁ + R₂ + ...',
      'Rangkaian paralel memiliki tegangan sama besar (V₁ = V₂), dengan 1/R_p = 1/R₁ + 1/R₂ + ...',
      'Energi listrik W = P · t dapat dihitung dalam joule maupun kWh.',
    ],
    realWorldExample:
      'Instalasi lampu di asrama santri dipasang secara paralel agar jika satu lampu padam, lampu lain tetap menyala terang.',
    samplePrompt:
      'Mengapa instalasi listrik rumah dan pondok selalu dipasang paralel daripada seri? Jelaskan dengan Hukum Ohm.',
  },
  {
    id: 'fis-optik-gelombang',
    subject: 'fisika',
    level: 'olimpiade',
    title: 'Gelombang, Pembiasan Snellius & Optik',
    formulaOrPrinciple: 'n₁ · sin θ₁ = n₂ · sin θ₂  |  v = λ · f',
    summary:
      'Gelombang merambatkan energi tanpa memindahkan materi secara permanen. Ketika cahaya melewati batas dua medium berbeda kerapatan optik, arah rambatnya mengalami pembiasan.',
    keyPoints: [
      'Frekuensi gelombang (f) tetap saat berpindah medium, sementara panjang gelombang (λ) dan laju (v) berubah.',
      'Pemantulan sempurna terjadi jika cahaya merambat dari medium rapat ke renggang melebihi sudut kritis.',
      'Persamaan lensa tipis: 1/f = 1/s + 1/s′ menentukan sifat bayangan nyata atau maya.',
    ],
    realWorldExample:
      'Prinsip pemantulan sempurna digunakan pada kabel serat optik untuk mengirim data internet berkecepatan tinggi.',
    samplePrompt:
      'Jelaskan syarat terjadinya pemantulan internal sempurna pada serat optik beserta penurunan sudut kritisnya.',
  },
];

export const STARTER_QUIZ_BANK: QuizQuestion[] = [
  {
    subject: 'Biologi',
    topic: 'Fotosintesis',
    question:
      'Pada proses fotosintesis tumbuhan hijau, gas oksigen (O₂) dilepaskan ke atmosfer sebagai hasil dari peristiwa...',
    options: [
      'Fiksasi karbon dioksida pada siklus Calvin di stroma',
      'Fotolisis molekul air (H₂O) pada reaksi terang di tilakoid',
      'Pemecahan molekul glukosa di dalam matriks mitokondria',
      'Pengikatan hidrogen oleh koenzim NADP⁺ di sitoplasma',
    ],
    correctIndex: 1,
    explanation:
      'Pada reaksi terang di membran tilakoid, energi cahaya memecah molekul air (2H₂O → 4H⁺ + 4e⁻ + O₂). Gas O₂ dilepaskan melalui stomata sedangkan elektron mengisi kekosongan pada fotosistem II.',
  },
  {
    subject: 'Kimia',
    topic: 'Asam-Basa & pH',
    question:
      'Larutan asam kuat HCl memiliki konsentrasi 0,001 M. Berapakah nilai pH larutan tersebut pada suhu 25 °C?',
    options: ['pH = 1', 'pH = 2', 'pH = 3', 'pH = 11'],
    correctIndex: 2,
    explanation:
      'HCl merupakan asam kuat bervalensi 1 yang terionisasi sempurna: [H⁺] = 1 × 0,001 M = 10⁻³ M. Maka pH = −log(10⁻³) = 3.',
  },
  {
    subject: 'Fisika',
    topic: 'Hukum Ohm & Rangkaian',
    question:
      'Dua buah resistor identik masing-masing bernilai 12 Ω dirangkai secara paralel dan dihubungkan ke sumber tegangan 12 V. Berapa kuat arus total yang keluar dari sumber?',
    options: ['0,5 A', '1,0 A', '2,0 A', '4,0 A'],
    correctIndex: 2,
    explanation:
      'Hambatan pengganti paralel: 1/R_p = 1/12 + 1/12 = 2/12, sehingga R_p = 6 Ω. Berdasarkan Hukum Ohm, I = V / R_p = 12 V / 6 Ω = 2,0 A.',
  },
  {
    subject: 'Biologi',
    topic: 'Transpor Tumbuhan',
    question:
      'Jaringan pembuluh tumbuhan yang berfungsi mengangkut air dan garam mineral secara searah dari akar menuju daun adalah...',
    options: ['Floem', 'Xilem', 'Kambium', 'Korteks'],
    correctIndex: 1,
    explanation:
      'Xilem mengangkut air dan mineral terlarut dari akar ke daun dibantu oleh daya isap daun (transpirasi), kapilaritas, dan tekanan akar. Floem mengangkut hasil fotosintesis ke seluruh bagian tumbuhan.',
  },
  {
    subject: 'Fisika',
    topic: 'Gerak Parabola',
    question:
      'Sebuah benda ditembakkan dengan sudut elevasi θ terhadap bidang datar. Pada titik tertinggi lintasannya, pernyataan manakah yang paling tepat?',
    options: [
      'Kecepatan benda bernilai nol total (v = 0)',
      'Percepatan gravitasi menjadi nol',
      'Komponen kecepatan vertikal vᵧ = 0, tetapi kecepatan horizontal vₓ tetap ada',
      'Energi potensial benda mencapai nilai minimum',
    ],
    correctIndex: 2,
    explanation:
      'Pada puncak lintasan gerak parabola, komponen vertikal kecepatan (vᵧ) berhenti sesaat sebelum turun kembali (vᵧ = 0), sedangkan komponen horizontal vₓ = v₀ cos θ tetap konstan.',
  },
];

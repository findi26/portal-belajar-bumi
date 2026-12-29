-- Migrasi 7: Soal Game Petualangan Bumi (game_kuis)
-- Menambahkan 10 soal pilihan ganda untuk Level 5 Kuis Petualangan.
-- Soal tersimpan di tabel public.questions dengan kategori game_kuis sehingga
-- terbaca di menu Soal Game guru, Kunci Jawaban, dan dimuat langsung oleh game.
-- Idempoten: ON CONFLICT (id) DO NOTHING, tidak mengubah soal lama.

begin;

insert into public.questions (id, category, sub_topic, question_text, options, correct_answer, explanation, created_by)
select
  v.id::uuid,
  'game_kuis',
  'Kuis Petualangan',
  v.question_text,
  v.options::jsonb,
  v.correct_answer,
  v.explanation,
  (
    select p.id
    from public.profiles p
    join auth.users u on u.id = p.id
    where lower(u.email) = 'dairyfindi@gmail.com'
      and p.role = 'guru'
    limit 1
  )
from (values
  (
    'b7e1c0d0-0000-4000-8000-000000000001',
    'Lapisan Bumi yang paling luar dan menjadi tempat tinggal makhluk hidup adalah ....',
    '{"A":"Kerak Bumi","B":"Mantel","C":"Inti Luar","D":"Inti Dalam"}',
    'A',
    'Kerak Bumi adalah lapisan paling luar dan relatif tipis, tempat manusia, hewan, dan tumbuhan hidup.'
  ),
  (
    'b7e1c0d0-0000-4000-8000-000000000002',
    'Lapisan Bumi yang paling tebal, yaitu sekitar 2.900 km, adalah ....',
    '{"A":"Kerak Bumi","B":"Mantel","C":"Inti Luar","D":"Inti Dalam"}',
    'B',
    'Mantel terletak tepat di bawah kerak dan merupakan lapisan paling tebal, sekitar 2.900 km.'
  ),
  (
    'b7e1c0d0-0000-4000-8000-000000000003',
    'Lapisan Bumi yang tersusun dari logam besi dan nikel dalam wujud cair adalah ....',
    '{"A":"Kerak Bumi","B":"Mantel","C":"Inti Luar","D":"Inti Dalam"}',
    'C',
    'Inti luar berwujud cair dan tersusun terutama dari besi dan nikel.'
  ),
  (
    'b7e1c0d0-0000-4000-8000-000000000004',
    'Lapisan Bumi yang berada di pusat Bumi dan berwujud padat adalah ....',
    '{"A":"Kerak Bumi","B":"Mantel","C":"Inti Luar","D":"Inti Dalam"}',
    'D',
    'Inti dalam berada di pusat Bumi dan tetap padat karena tekanan yang sangat besar.'
  ),
  (
    'b7e1c0d0-0000-4000-8000-000000000005',
    'Batuan utama penyusun kerak benua adalah ....',
    '{"A":"Granit","B":"Basalt","C":"Marmer","D":"Kapur"}',
    'A',
    'Kerak benua tersusun terutama dari batuan granit, sedangkan kerak samudra tersusun dari basalt.'
  ),
  (
    'b7e1c0d0-0000-4000-8000-000000000006',
    'Batuan utama penyusun kerak samudra adalah ....',
    '{"A":"Granit","B":"Basalt","C":"Batu apung","D":"Kuarsa"}',
    'B',
    'Kerak samudra lebih tipis dan padat, serta tersusun terutama dari batuan basalt.'
  ),
  (
    'b7e1c0d0-0000-4000-8000-000000000007',
    'Arus konveksi yang terjadi di mantel Bumi menyebabkan ....',
    '{"A":"Air laut menguap","B":"Gunung meletus setiap hari","C":"Lempeng Bumi bergerak","D":"Inti Bumi membeku total"}',
    'C',
    'Arus konveksi di mantel mendorong dan menggerakkan lempeng Bumi yang berada di atasnya.'
  ),
  (
    'b7e1c0d0-0000-4000-8000-000000000008',
    'Medan magnet Bumi terbentuk karena ....',
    '{"A":"Angin di permukaan Bumi","B":"Hujan di pegunungan","C":"Gerak Bumi mengelilingi Matahari","D":"Pergerakan logam cair di inti luar"}',
    'D',
    'Pergerakan logam cair di inti luar menghasilkan medan magnet yang melindungi Bumi.'
  ),
  (
    'b7e1c0d0-0000-4000-8000-000000000009',
    'Inti dalam tetap berwujud padat meskipun suhunya sangat tinggi karena ....',
    '{"A":"Tekanan di pusat Bumi sangat besar","B":"Tidak ada logam di dalamnya","C":"Suhunya sangat rendah","D":"Terdapat banyak air"}',
    'A',
    'Tekanan yang sangat besar di pusat Bumi membuat besi dan nikel di inti dalam tetap padat.'
  ),
  (
    'b7e1c0d0-0000-4000-8000-000000000010',
    'Urutan lapisan Bumi dari yang paling luar ke paling dalam adalah ....',
    '{"A":"Mantel, Kerak, Inti Luar, Inti Dalam","B":"Kerak, Mantel, Inti Luar, Inti Dalam","C":"Kerak, Inti Luar, Mantel, Inti Dalam","D":"Inti Dalam, Inti Luar, Mantel, Kerak"}',
    'B',
    'Urutan lapisan Bumi dari luar ke dalam adalah Kerak, Mantel, Inti Luar, lalu Inti Dalam.'
  )
) as v(id, question_text, options, correct_answer, explanation)
on conflict (id) do nothing;

commit;

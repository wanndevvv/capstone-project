const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const prisma = require('../config/db');

/**
 * Script Seeder Menu Resmi UMKM Frozen Food Azizah
 * Mentranskripsikan seluruh 65 item produk dari catatan papan menu UMKM
 * ke dalam 6 kategori utama dengan harga Rupiah akurat (dikalikan 1.000).
 */

const UMKM_CATEGORIES = [
  'Indomina',
  'Cidea',
  'Shifudu',
  'Sunfish',
  'Daging & Aneka Olahan',
  'Sosis & Burger Olahan',
];

const UMKM_PRODUCTS = [
  // =========================================================================
  // 1. INDOMINA
  // =========================================================================
  {
    category: 'Indomina',
    name: 'Lobster Flavor Roll Ikan Lobster',
    price: 28000,
    unit: 'pack 500gr',
    stock: 25,
    minStock: 5,
    description: 'Roll olahan ikan lezat bercita rasa lobster gurih dan padat dari Indomina.',
    imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Indomina',
    name: 'Keong Fish',
    price: 26000,
    unit: 'pack 500gr',
    stock: 20,
    minStock: 5,
    description: 'Olahan daging ikan berbentuk keong unik dengan tekstur kenyal dari Indomina.',
    imageUrl: 'https://images.unsplash.com/photo-1559847844-5315695dadae?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Indomina',
    name: 'Bakso Ikan Indomina',
    price: 25000,
    unit: 'pack 500gr',
    stock: 30,
    minStock: 6,
    description: 'Bakso ikan kenyal gurih pilihan dari Indomina, cocok untuk kuah sup maupun bakaran.',
    imageUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Indomina',
    name: 'Bakso Mix Indomina',
    price: 33000,
    unit: 'pack 500gr',
    stock: 22,
    minStock: 5,
    description: 'Aneka varian bakso seafood campur lengkap dari Indomina untuk hidangan suki dan shabu.',
    imageUrl: 'https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Indomina',
    name: 'Cikua (Chikuwa) Indomina',
    price: 33000,
    unit: 'pack 500gr',
    stock: 28,
    minStock: 5,
    description: 'Chikuwa tabung olahan ikan laut khas Jepang berkualitas tinggi merk Indomina.',
    imageUrl: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Indomina',
    name: 'Sosis Bambu Indomina',
    price: 26000,
    unit: 'pack 500gr',
    stock: 24,
    minStock: 5,
    description: 'Olahan ikan bentuk sosis bambu khas Indomina yang lembut, kenyal, dan sedap.',
    imageUrl: 'https://images.unsplash.com/photo-1585325701165-351af916e581?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Indomina',
    name: 'Kue Ikan Finisi',
    price: 30000,
    unit: 'pack 500gr',
    stock: 18,
    minStock: 4,
    description: 'Fish cake tradisional finisi Indomina dengan cita rasa rempah ikan gurih autentik.',
    imageUrl: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Indomina',
    name: 'Olahan Bentuk Udang Indomina',
    price: 32000,
    unit: 'pack 500gr',
    stock: 20,
    minStock: 5,
    description: 'Olahan ikan beku berbentuk udang lezat dan menggugah selera dari Indomina.',
    imageUrl: 'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Indomina',
    name: 'Olahan Bentuk Bebek Indomina',
    price: 32000,
    unit: 'pack 500gr',
    stock: 20,
    minStock: 5,
    description: 'Olahan ikan lucu berbentuk bebek yang disukai anak-anak dan keluarga dari Indomina.',
    imageUrl: 'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Indomina',
    name: 'Otak-otak Lancip Indomina',
    price: 26000,
    unit: 'pack 500gr',
    stock: 25,
    minStock: 5,
    description: 'Otak-otak ikan bentuk lancip khas Indomina dengan bumbu rempah pas dan gurih.',
    imageUrl: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Indomina',
    name: 'Salmon Fish Cake Indomina',
    price: 30000,
    unit: 'pack 500gr',
    stock: 22,
    minStock: 5,
    description: 'Kue ikan lembut kaya gizi dengan ekstrak ikan salmon berkualitas dari Indomina.',
    imageUrl: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Indomina',
    name: 'Bakso Udang Indomina',
    price: 28000,
    unit: 'pack 500gr',
    stock: 26,
    minStock: 5,
    description: 'Bakso udang kenyal nikmat Indomina, sangat pas untuk kuah bakso dan panggangan.',
    imageUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Indomina',
    name: 'Coin Star Indomina',
    price: 26000,
    unit: 'pack 500gr',
    stock: 19,
    minStock: 5,
    description: 'Olahan ikan bentuk koin bintang Indomina yang renyah dan gurih saat digoreng.',
    imageUrl: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Indomina',
    name: 'Otak-otak Piramid Indomina',
    price: 25000,
    unit: 'pack 500gr',
    stock: 22,
    minStock: 5,
    description: 'Otak-otak ikan bentuk piramida unik Indomina bertekstur padat dan lembut.',
    imageUrl: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Indomina',
    name: 'Dumpling Ayam + Keju Indomina',
    price: 33000,
    unit: 'pack 500gr',
    stock: 35,
    minStock: 8,
    description: 'Dumpling perpaduan daging ayam gurih dan lelehan keju lumer istimewa Indomina.',
    imageUrl: 'https://images.unsplash.com/photo-1498654896293-37aacf113fd9?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Indomina',
    name: 'Two Twister Indomina',
    price: 30000,
    unit: 'pack 500gr',
    stock: 20,
    minStock: 5,
    description: 'Olahan seafood spiral dua warna dengan kelezatan ganda dari Indomina.',
    imageUrl: 'https://images.unsplash.com/photo-1559847844-5315695dadae?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Indomina',
    name: 'Stik Salmon Indomina',
    price: 28000,
    unit: 'pack 500gr',
    stock: 24,
    minStock: 5,
    description: 'Stik ikan beraroma salmon gurih dan bergizi tinggi cocok untuk camilan keluarga.',
    imageUrl: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Indomina',
    name: 'Stik Kepiting Indomina',
    price: 28000,
    unit: 'pack 500gr',
    stock: 25,
    minStock: 5,
    description: 'Stik surimi rasa kepiting manis gurih alami favorit anak-anak dari Indomina.',
    imageUrl: 'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Indomina',
    name: 'Fish Tofu Indomina',
    price: 25000,
    unit: 'pack 500gr',
    stock: 30,
    minStock: 6,
    description: 'Tahu ikan lembut kaya protein dari Indomina, nikmat untuk steamboat dan goreng.',
    imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=80',
  },

  // =========================================================================
  // 2. CIDEA
  // =========================================================================
  {
    category: 'Cidea',
    name: 'Crabstik Cidea 1 kg',
    price: 65000,
    unit: 'pack 1kg',
    stock: 20,
    minStock: 4,
    description: 'Crab stick kualitas premium kemasan hemat 1 kg merk Cidea untuk resto dan keluarga.',
    imageUrl: 'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Cidea',
    name: 'Dou Twister Cidea',
    price: 32000,
    unit: 'pack 500gr',
    stock: 18,
    minStock: 4,
    description: 'Duo twister spiral olahan seafood lembut dan nikmat dari Cidea.',
    imageUrl: 'https://images.unsplash.com/photo-1559847844-5315695dadae?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Cidea',
    name: 'Dumpling Ayam + Keju Cidea',
    price: 35000,
    unit: 'pack 500gr',
    stock: 25,
    minStock: 6,
    description: 'Dumpling isi daging ayam padat dan keju leleh istimewa merk Cidea.',
    imageUrl: 'https://images.unsplash.com/photo-1498654896293-37aacf113fd9?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Cidea',
    name: 'Cikua 500 gr Cidea',
    price: 35000,
    unit: 'pack 500gr',
    stock: 26,
    minStock: 5,
    description: 'Chikuwa premium 500 gram merk Cidea bertekstur kenyal khas olahan ikan laut pilihan.',
    imageUrl: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Cidea',
    name: 'Kembang Cumi Cidea',
    price: 38000,
    unit: 'pack 500gr',
    stock: 20,
    minStock: 5,
    description: 'Olahan cumi mekar kembang cantik Cidea yang renyah dan gurih saat dimasak.',
    imageUrl: 'https://images.unsplash.com/photo-1559847844-5315695dadae?w=500&auto=format&fit=crop&q=80',
  },

  // =========================================================================
  // 3. SHIFUDU
  // =========================================================================
  {
    category: 'Shifudu',
    name: 'Dumpling Ayam Pcs Shifudu',
    price: 33000,
    unit: 'pack 500gr',
    stock: 28,
    minStock: 6,
    description: 'Dumpling ayam Shifudu dengan kulit lembut dan isian daging ayam tebal berkaldu.',
    imageUrl: 'https://images.unsplash.com/photo-1498654896293-37aacf113fd9?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Shifudu',
    name: 'Flower Twister Shifudu',
    price: 28000,
    unit: 'pack 500gr',
    stock: 20,
    minStock: 5,
    description: 'Olahan ikan beku berbentuk bunga mekar indah dan rasa sedap dari Shifudu.',
    imageUrl: 'https://images.unsplash.com/photo-1559847844-5315695dadae?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Shifudu',
    name: 'Baso Kepiting Shifudu',
    price: 28000,
    unit: 'pack 500gr',
    stock: 22,
    minStock: 5,
    description: 'Bakso olahan kepiting kenyal beraroma khas laut dari Shifudu.',
    imageUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Shifudu',
    name: 'Otak-otak Ikan Shifudu',
    price: 28000,
    unit: 'pack 500gr',
    stock: 25,
    minStock: 5,
    description: 'Otak-otak ikan khas Shifudu dengan racikan bumbu rempah tradisional gurih mantap.',
    imageUrl: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Shifudu',
    name: 'Steamboat Suki Shifudu',
    price: 35000,
    unit: 'pack 500gr',
    stock: 30,
    minStock: 6,
    description: 'Paket suki steamboat komplit aneka olahan seafood + bumbu saus lezat dari Shifudu.',
    imageUrl: 'https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Shifudu',
    name: 'Crab Stik Shifudu',
    price: 30000,
    unit: 'pack 500gr',
    stock: 24,
    minStock: 5,
    description: 'Crab stick lembut berkualitas dari Shifudu untuk sup, salad, dan gorengan.',
    imageUrl: 'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Shifudu',
    name: 'Two Twister Shifudu',
    price: 35000,
    unit: 'pack 500gr',
    stock: 18,
    minStock: 4,
    description: 'Two twister spiral gurih empuk Shifudu dalam kemasan praktis higienis.',
    imageUrl: 'https://images.unsplash.com/photo-1559847844-5315695dadae?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Shifudu',
    name: 'Dumpling Mix Shifudu',
    price: 33000,
    unit: 'pack 500gr',
    stock: 26,
    minStock: 5,
    description: 'Aneka varian dumpling campur Shifudu (ayam, keju, seafood) dalam satu kemasan.',
    imageUrl: 'https://images.unsplash.com/photo-1498654896293-37aacf113fd9?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Shifudu',
    name: 'Cikua Shifudu',
    price: 33000,
    unit: 'pack 500gr',
    stock: 25,
    minStock: 5,
    description: 'Chikuwa ikan berkualitas tinggi merk Shifudu, kenyal, padat, dan lezat.',
    imageUrl: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=500&auto=format&fit=crop&q=80',
  },

  // =========================================================================
  // 4. SUNFISH
  // =========================================================================
  {
    category: 'Sunfish',
    name: 'Kembang Cumi Sunfish',
    price: 33000,
    unit: 'pack 500gr',
    stock: 24,
    minStock: 5,
    description: 'Olahan kembang cumi gurih mekar Sunfish cocok untuk panggangan, kuah, & shabu.',
    imageUrl: 'https://images.unsplash.com/photo-1559847844-5315695dadae?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Sunfish',
    name: 'Capit Kepiting Sunfish',
    price: 33000,
    unit: 'pack 500gr',
    stock: 22,
    minStock: 5,
    description: 'Capit kepiting tiruan dengan surimi berkualitas premium dari Sunfish.',
    imageUrl: 'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Sunfish',
    name: 'Crab Stik 500gr Sunfish',
    price: 32000,
    unit: 'pack 500gr',
    stock: 26,
    minStock: 5,
    description: 'Crab stick kemasan 500 gram merk Sunfish dengan rasa manis gurih alami.',
    imageUrl: 'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Sunfish',
    name: 'Sosis Salju Sunfish',
    price: 26000,
    unit: 'pack 500gr',
    stock: 20,
    minStock: 5,
    description: 'Sosis putih salju bertekstur lembut dan gurih khas olahan ikan Sunfish.',
    imageUrl: 'https://images.unsplash.com/photo-1585325701165-351af916e581?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Sunfish',
    name: 'Sosis Bambu Sunfish',
    price: 26000,
    unit: 'pack 500gr',
    stock: 20,
    minStock: 5,
    description: 'Sosis bambu olahan ikan lezat dan berserat kenyal dari Sunfish.',
    imageUrl: 'https://images.unsplash.com/photo-1585325701165-351af916e581?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Sunfish',
    name: 'Dumpling Ayam + Keju + Mix Sunfish',
    price: 33000,
    unit: 'pack 500gr',
    stock: 28,
    minStock: 6,
    description: 'Dumpling aneka rasa ayam dan keju kombinasi terbaik dari Sunfish.',
    imageUrl: 'https://images.unsplash.com/photo-1498654896293-37aacf113fd9?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Sunfish',
    name: 'Baso Cumi Sunfish',
    price: 28000,
    unit: 'pack 500gr',
    stock: 25,
    minStock: 5,
    description: 'Bakso cumi kenyal segar dengan rasa gurih laut yang khas dari Sunfish.',
    imageUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Sunfish',
    name: 'Baso Lobster Sunfish',
    price: 27000,
    unit: 'pack 500gr',
    stock: 24,
    minStock: 5,
    description: 'Bakso lobster nikmat lezat Sunfish untuk santapan keluarga dan usaha kuliner.',
    imageUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Sunfish',
    name: 'Cikua Sunfish',
    price: 33000,
    unit: 'pack 500gr',
    stock: 25,
    minStock: 5,
    description: 'Chikuwa ikan Sunfish resep istimewa, kenyal dan tebal beraroma sedap.',
    imageUrl: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Sunfish',
    name: 'Bentuk Ikan & Udang Sunfish',
    price: 33000,
    unit: 'pack 500gr',
    stock: 20,
    minStock: 5,
    description: 'Olahan seafood bentuk ikan dan udang campur dari Sunfish yang disukai anak-anak.',
    imageUrl: 'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=500&auto=format&fit=crop&q=80',
  },

  // =========================================================================
  // 5. DAGING & ANEKA OLAHAN
  // =========================================================================
  {
    category: 'Daging & Aneka Olahan',
    name: 'Mix Belly Slice',
    price: 60000,
    unit: 'pack 500gr',
    stock: 20,
    minStock: 4,
    description: 'Irisan daging sapi mix belly juicy berlemak gurih untuk suki, grill & shabu shabu.',
    imageUrl: 'https://images.unsplash.com/photo-1588168333986-5078d3ae3976?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Daging & Aneka Olahan',
    name: 'Tulang Rangu Sapi',
    price: 60000,
    unit: 'pack 500gr',
    stock: 18,
    minStock: 4,
    description: 'Tulang rangu sapi muda empuk kenyal gurih, favorit untuk bakso rangu & sup kuah.',
    imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Daging & Aneka Olahan',
    name: 'Kentang MyChef Crinkle 1 kg',
    price: 40000,
    unit: 'pack 1kg',
    stock: 25,
    minStock: 5,
    description: 'Kentang goreng potongan gerigi crinkle cut kemasan 1 kg renyah dan gurih dari MyChef.',
    imageUrl: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Daging & Aneka Olahan',
    name: 'Rumah Dimsum Siomay',
    price: 25000,
    unit: 'pack isi 10',
    stock: 30,
    minStock: 6,
    description: 'Dimsum siomay ayam aneka topping gurih lembut buatan Rumah Dimsum higienis.',
    imageUrl: 'https://images.unsplash.com/photo-1498654896293-37aacf113fd9?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Daging & Aneka Olahan',
    name: 'Cireng Box Bumbu Rujak',
    price: 16000,
    unit: 'box',
    stock: 35,
    minStock: 8,
    description: 'Cireng krispi khas dalam kemasan box lengkap dengan cocolan bumbu rujak pedas manis.',
    imageUrl: 'https://images.unsplash.com/photo-1562967914-608f82629710?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Daging & Aneka Olahan',
    name: 'Kulit Lumpia',
    price: 17000,
    unit: 'pack',
    stock: 40,
    minStock: 10,
    description: 'Kulit lumpia elastis dan tidak mudah sobek, renyah garing sempurna saat digoreng.',
    imageUrl: 'https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Daging & Aneka Olahan',
    name: 'Kulit Kebab Tortilla',
    price: 32000,
    unit: 'pack isi 20',
    stock: 25,
    minStock: 5,
    description: 'Kulit tortilla kebab lembut, wangi, dan tidak kaku untuk hidangan kebab rumahan.',
    imageUrl: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Daging & Aneka Olahan',
    name: 'Kulit Pangsit Serbaguna',
    price: 10000,
    unit: 'pack',
    stock: 45,
    minStock: 10,
    description: 'Kulit pangsit serbaguna untuk rebusan kuah bakso maupun digoreng krispi gurih.',
    imageUrl: 'https://images.unsplash.com/photo-1498654896293-37aacf113fd9?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Daging & Aneka Olahan',
    name: 'Kentang FIESTA 500 gr',
    price: 25000,
    unit: 'pack 500gr',
    stock: 30,
    minStock: 6,
    description: 'French fries shoestring renyah keemasan merk ternama Fiesta kemasan 500 gram.',
    imageUrl: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Daging & Aneka Olahan',
    name: 'Jamur Enoki Segar',
    price: 8000,
    unit: 'pack',
    stock: 35,
    minStock: 8,
    description: 'Jamur enoki segar bersih pilihan, pelengkap sempurna hidangan shabu, suki, dan sup.',
    imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Daging & Aneka Olahan',
    name: 'Selada Daun Segar',
    price: 13000,
    unit: 'pack',
    stock: 25,
    minStock: 5,
    description: 'Daun selada segar renyah bersih untuk pendamping daging grill beku dan hidangan sehat.',
    imageUrl: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500&auto=format&fit=crop&q=80',
  },

  // =========================================================================
  // 6. SOSIS & BURGER OLAHAN
  // =========================================================================
  {
    category: 'Sosis & Burger Olahan',
    name: 'Sosis Salam 750 gr',
    price: 28000,
    unit: 'pack 750gr',
    stock: 30,
    minStock: 6,
    description: 'Sosis ayam/sapi Salam hemat kemasan 750 gram untuk lauk keluarga dan bekal anak.',
    imageUrl: 'https://images.unsplash.com/photo-1585325701165-351af916e581?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Sosis & Burger Olahan',
    name: 'Sosis Salam 500 gr',
    price: 20000,
    unit: 'pack 500gr',
    stock: 35,
    minStock: 8,
    description: 'Sosis Salam kemasan sedang 500 gram ramah kantong dengan cita rasa mantap.',
    imageUrl: 'https://images.unsplash.com/photo-1585325701165-351af916e581?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Sosis & Burger Olahan',
    name: 'Sosis Salam 1 kg',
    price: 38000,
    unit: 'pack 1kg',
    stock: 30,
    minStock: 6,
    description: 'Sosis Salam kemasan jumbo 1 kg ekonomis untuk usaha kuliner dan konsumsi keluarga.',
    imageUrl: 'https://images.unsplash.com/photo-1585325701165-351af916e581?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Sosis & Burger Olahan',
    name: 'Sosis Salam Isi 13',
    price: 33000,
    unit: 'pack isi 13',
    stock: 25,
    minStock: 5,
    description: 'Sosis Salam ukuran tebal isi 13 pcs, sangat nikmat untuk sosis bakar dan goreng.',
    imageUrl: 'https://images.unsplash.com/photo-1585325701165-351af916e581?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Sosis & Burger Olahan',
    name: 'Sosis Salam Isi 8',
    price: 35000,
    unit: 'pack isi 8',
    stock: 25,
    minStock: 5,
    description: 'Sosis Salam jumbo isi 8 pcs ukuran besar untuk panggangan sosis bakar barbeque.',
    imageUrl: 'https://images.unsplash.com/photo-1585325701165-351af916e581?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Sosis & Burger Olahan',
    name: 'Hemato Sosis Bakar 1 kg',
    price: 30000,
    unit: 'pack 1kg',
    stock: 28,
    minStock: 6,
    description: 'Sosis khusus bakar merk Hemato 1 kg beraroma asap daging yang menggoda selera.',
    imageUrl: 'https://images.unsplash.com/photo-1585325701165-351af916e581?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Sosis & Burger Olahan',
    name: 'Hemato Sosis Bakar 95',
    price: 30000,
    unit: 'pack 500gr',
    stock: 24,
    minStock: 5,
    description: 'Sosis bakar Hemato varian 95 kemasan praktis dengan rasa gurih khas bumbu bakar.',
    imageUrl: 'https://images.unsplash.com/photo-1585325701165-351af916e581?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Sosis & Burger Olahan',
    name: 'Hemato Sosis Ayam Lite 67 x 1 kg',
    price: 37000,
    unit: 'pack 1kg',
    stock: 25,
    minStock: 5,
    description: 'Sosis ayam lite isi 67 pcs kemasan jumbo 1 kg hemat untuk jualan dan bekal sekolah.',
    imageUrl: 'https://images.unsplash.com/photo-1585325701165-351af916e581?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Sosis & Burger Olahan',
    name: 'Sosis Yona 1 kg',
    price: 65000,
    unit: 'pack 1kg',
    stock: 20,
    minStock: 4,
    description: 'Sosis daging sapi premium merk Yona 1 kg bertekstur juicy dan renyah selongsongnya.',
    imageUrl: 'https://images.unsplash.com/photo-1585325701165-351af916e581?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Sosis & Burger Olahan',
    name: 'Sosis Yona 500 gr',
    price: 37000,
    unit: 'pack 500gr',
    stock: 22,
    minStock: 5,
    description: 'Sosis sapi premium Yona kemasan 500 gram pilihan favorit keluarga Indonesia.',
    imageUrl: 'https://images.unsplash.com/photo-1585325701165-351af916e581?w=500&auto=format&fit=crop&q=80',
  },
  {
    category: 'Sosis & Burger Olahan',
    name: 'VITALIA Burger Sapi 280 gr',
    price: 13000,
    unit: 'pack 280gr',
    stock: 30,
    minStock: 6,
    description: 'Patty daging burger sapi olahan Vitalia 280 gram, gurih, lezat, dan cepat disajikan.',
    imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=80',
  },
];

async function seedUmkmMenu() {
  console.log('🚀 Memulai sinkronisasi Kategori & Produk Menu UMKM ke Database Neon PostgreSQL...');

  // 1. Simpan atau pastikan keberadaan 6 Kategori Menu
  const categoryMap = {};
  for (const catName of UMKM_CATEGORIES) {
    const category = await prisma.category.upsert({
      where: { name: catName },
      update: {},
      create: { name: catName },
    });
    categoryMap[catName] = category.id;
    console.log(`✅ Kategori: "${catName}" -> ID: ${category.id}`);
  }

  // 2. Bersihkan produk lama (jika ada) dan masukkan 59 produk UMKM
  console.log(`📦 Memasukkan ${UMKM_PRODUCTS.length} produk menu UMKM ke database...`);
  let insertedCount = 0;

  for (const item of UMKM_PRODUCTS) {
    const categoryId = categoryMap[item.category];

    // Cek apakah produk dengan nama yang sama sudah ada
    const existing = await prisma.product.findFirst({
      where: { name: item.name },
    });

    if (existing) {
      await prisma.product.update({
        where: { id: existing.id },
        data: {
          categoryId,
          price: item.price,
          unit: item.unit,
          stock: item.stock,
          minStock: item.minStock,
          description: item.description,
          imageUrl: item.imageUrl,
          isActive: true,
        },
      });
    } else {
      await prisma.product.create({
        data: {
          name: item.name,
          categoryId,
          price: item.price,
          unit: item.unit,
          stock: item.stock,
          minStock: item.minStock,
          description: item.description,
          imageUrl: item.imageUrl,
          isActive: true,
        },
      });
    }
    insertedCount++;
  }

  console.log(`🎉 Berhasil memasukkan/memperbarui ${insertedCount} produk ke database PostgreSQL!`);

  // Verifikasi total
  const totalProducts = await prisma.product.count();
  const totalCats = await prisma.category.count();
  console.log(`📊 Total Kategori di DB: ${totalCats}`);
  console.log(`📊 Total Produk di DB: ${totalProducts}`);
}

seedUmkmMenu()
  .catch((e) => {
    console.error('❌ Gagal seeding menu UMKM:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

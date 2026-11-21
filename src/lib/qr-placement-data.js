/** Presentation suggestions, not new print sizes, products or event settings. */
export const QR_PLACEMENTS = [
 {id:'table',size:'A6',width:105,height:148,label:'Meja tetamu',material:'Kad & pemegang kayu',description:'Di sisi bunga dan nombor meja, supaya tetamu boleh mengimbas sambil duduk.',alt:'Ilustrasi kad QR dengan pemegang kayu.',registration:[32.1,10.8,35.4,68.7]},
 {id:'welcome',size:'A5',width:148,height:210,label:'Meja sambutan',material:'Pemegang akrilik',description:'Letakkan bersama buku tetamu di meja sambutan, sedia menyambut setiap kenangan.',alt:'Ilustrasi pemegang QR akrilik.',registration:[32.16,17.67,32.68,69.24]},
 {id:'memory',size:'A4',width:210,height:297,label:'Sudut kenangan',material:'Bingkai emas',description:'Satu sudut kecil untuk gambar, ucapan dan kenangan yang dikongsi bersama.',alt:'Ilustrasi rekaan QR berbingkai emas.',registration:[29.1,8.5,41,82.7]},
 {id:'entrance',size:'A3',width:297,height:420,label:'Pintu masuk',material:'Papan & easel',description:'Sambut tetamu dengan satu imbasan sebelum mereka melangkah masuk ke majlis.',alt:'Ilustrasi papan QR dengan easel.',registration:[34.83,15.04,29.88,57.42]}
];
export const placementOf = id => QR_PLACEMENTS.find(p=>p.id===id)||QR_PLACEMENTS[0];

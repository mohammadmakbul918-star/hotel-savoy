/**
 * Hotel Savoy — Editable Menu Card Data
 * Edit dish names, categories, veg/non-veg type, prices, or photos here.
 *
 * Price formats supported:
 *  - Number (e.g. 270) -> displays "₹270"
 *  - Object with dual prices:
 *      { H: 250, F: 420 } -> Half / Full
 *      { P: 15, B: 18 }   -> Plain / Butter
 *      { B: 40 }          -> Butter only
 *  - String (e.g. "MRP / At Counter") -> displays custom text
 *
 * Note: Only unique 1-to-1 dish photos are assigned so no two products share a duplicate photo.
 * Dishes without an explicit `photo` render a clean Veg / Non-Veg emblem badge.
 */
window.SAVOY_MENU_CONFIG = {
  phoneDisplay: '9137611233',
  phoneHref: 'tel:+919137611233',
  whatsappNumber: '919137611233',
  mapsUrl: 'https://maps.app.goo.gl/FRXipdxEdGwyJ8um8'
};

window.SAVOY_MENU_CATEGORIES = [
  {
    id: 'specialities',
    title: 'Specialities',
    badge: 'Tandoor & Kebabs',
    diet: 'non-veg',
    description: 'Charcoal-grilled tandoori starters & kebab platters served sizzling hot.'
  },
  {
    id: 'chicken',
    title: 'Chicken',
    badge: 'Mughlai & Indian Gravy',
    diet: 'non-veg',
    description: 'Rich Mughlai and highway-style chicken gravies — from Butter Chicken to Murg Musallam.'
  },
  {
    id: 'indian-main-course',
    title: 'Indian Main Course',
    badge: 'Pure Veg Gravies',
    diet: 'veg',
    description: 'Freshly cooked vegetarian curries, handi specialities, kaju & mushroom dishes.'
  },
  {
    id: 'paneer',
    title: 'Paneer',
    badge: 'Chef Favourites',
    diet: 'veg',
    description: 'Soft cottage cheese simmered in creamy, spicy, and smoky Indian gravies.'
  },
  {
    id: 'dal',
    title: 'Dal',
    badge: 'Comfort Classics',
    diet: 'veg',
    description: 'Homestyle dals and comforting butter khichdi tempered with ghee and spices.'
  },
  {
    id: 'roti',
    title: 'Roti',
    badge: 'P = Plain · B = Butter',
    diet: 'veg',
    description: 'Freshly baked tandoori rotis, naans, kulchas, and tawa chapatis.'
  },
  {
    id: 'biryani-pulav',
    title: 'Biryani & Pulav',
    badge: 'Veg & Non-Veg',
    diet: 'mixed',
    description: 'Fragrant basmati biryanis, pulao, and rice specials with H (Half) & F (Full) options.'
  },
  {
    id: 'salad-papad',
    title: 'Salad / Papad',
    badge: 'Crispy Accompaniments',
    diet: 'veg',
    description: 'Roasted, fried, and topped masala papads to pair with your meal.'
  },
  {
    id: 'soups',
    title: 'Soups',
    badge: 'Served Piping Hot',
    diet: 'non-veg',
    description: 'Hearty Chinese-style chicken soups freshly prepared to order.'
  },
  {
    id: 'chinese',
    title: 'Chinese',
    badge: 'Starters, Rice & Noodles',
    diet: 'mixed',
    description: 'Indo-Chinese dry & gravy starters, crispy lollipops, fried rice, and hakka noodles.'
  },
  {
    id: 'cold-mix',
    title: 'Cold Mix',
    badge: 'Chilled Refreshers',
    diet: 'veg',
    description: 'Thick Punjabi lassi, special dry-fruit lassi, and spiced buttermilk.'
  },
  {
    id: 'egg',
    title: 'Egg',
    badge: 'Quick Protein',
    diet: 'non-veg',
    description: 'Freshly made egg masala, bhurji, omelettes, half fry, and boiled eggs.'
  },
  {
    id: 'keema',
    title: 'Keema',
    badge: 'Mutton Specials',
    diet: 'non-veg',
    description: 'Spiced minced mutton preparations — classic, fry, and ghotala style.'
  },
  {
    id: 'snacks',
    title: 'Snacks',
    badge: 'Highway Breakfast & Bites',
    diet: 'veg',
    description: 'Fresh highway breakfast favourites and light snacks all day.'
  },
  {
    id: 'desserts',
    title: 'Desserts',
    badge: 'Sweets & Fresh Juices',
    diet: 'veg',
    description: 'Traditional kheer, custard, sitaphal treat, mint juice, and chilled limbu sarbat.'
  },
  {
    id: 'beverage',
    title: 'Beverage',
    badge: 'Hot Tea & Coffee',
    diet: 'veg',
    description: 'Kadak highway chai, special tea, Nescafe, black tea, and hot milk.'
  },
  {
    id: 'ice-cream',
    title: 'Ice Cream',
    badge: 'Scoops, Sticks & Cups',
    diet: 'veg',
    description: 'Assorted ice cream flavours, sticks & bars, and vanilla cups (served at counter MRP).'
  }
];

window.SAVOY_MENU_ITEMS = [
  // SPECIALITIES (Non-Veg)
  { name: 'Chicken Tandoori (Full)', category: 'specialities', veg: false, price: 470, photo: 'assets/images/menu/dishes/chicken-tandoori.jpg' },
  { name: 'Chicken Tandoori (Half)', category: 'specialities', veg: false, price: 270 },
  { name: 'Chicken Tikka (6 pcs)', category: 'specialities', veg: false, price: 220, photo: 'assets/images/menu/dishes/specialities-tikka-kebab.jpg' },
  { name: 'Chicken Pahadi Kebab', category: 'specialities', veg: false, price: 240, photo: 'assets/images/menu/dishes/chicken-pahadi-kebab.jpg' },
  { name: 'Chicken Banjara Kebab', category: 'specialities', veg: false, price: 240 },
  { name: 'Chicken Seekh Kebab', category: 'specialities', veg: false, price: 240, photo: 'assets/images/menu/dishes/chicken-seekh-kebab.jpg' },
  { name: 'Chicken Mini Platter', category: 'specialities', veg: false, price: 420, photo: 'assets/images/menu/dishes/chicken-platter.jpg' },
  { name: 'Chicken Malai Kebab', category: 'specialities', veg: false, price: 270, photo: 'assets/images/menu/dishes/chicken-malai-kebab.jpg' },

  // CHICKEN (Non-Veg)
  { name: 'Chicken Spl. Savoy', category: 'chicken', veg: false, price: 340, special: true },
  { name: 'Butter Chicken', category: 'chicken', veg: false, price: 270, photo: 'assets/images/menu/dishes/butter-chicken.jpg' },
  { name: 'Chicken Tikka Masala', category: 'chicken', veg: false, price: 270 },
  { name: 'Chicken Moghlai', category: 'chicken', veg: false, price: 250 },
  { name: 'Chicken Afgani', category: 'chicken', veg: false, price: 270 },
  { name: 'Chicken Masala', category: 'chicken', veg: false, price: 200 },
  { name: 'Chicken Lazeez', category: 'chicken', veg: false, price: 270 },
  { name: 'Chicken Hyderabadi', category: 'chicken', veg: false, price: 250 },
  { name: 'Chicken Kadhai', category: 'chicken', veg: false, price: 250 },
  { name: 'Chicken Angara', category: 'chicken', veg: false, price: 350, photo: 'assets/images/menu/dishes/chicken-masala-angara.jpg' },
  { name: 'Chicken Handi', category: 'chicken', veg: false, price: { H: 250, F: 420 }, photo: 'assets/images/menu/dishes/chicken-handi.jpg' },
  { name: 'Chicken Kolhapuri', category: 'chicken', veg: false, price: 220 },
  { name: 'Murg Musallam', category: 'chicken', veg: false, price: { H: 380, F: 700 } },
  { name: 'Chicken Tawa', category: 'chicken', veg: false, price: 290 },

  // INDIAN MAIN COURSE (Veg)
  { name: 'Veg Spl. Savoy', category: 'indian-main-course', veg: true, price: 320, special: true },
  { name: 'Chana Masala', category: 'indian-main-course', veg: true, price: 170, photo: 'assets/images/menu/dishes/chana-masala.jpg' },
  { name: 'Sev Masala', category: 'indian-main-course', veg: true, price: 170 },
  { name: 'Bhindi Masala', category: 'indian-main-course', veg: true, price: 170, photo: 'assets/images/menu/dishes/bhindi-masala.jpg' },
  { name: 'Bhindi Fry', category: 'indian-main-course', veg: true, price: 190 },
  { name: 'Aloo Gobi', category: 'indian-main-course', veg: true, price: 190, photo: 'assets/images/menu/dishes/aloo-gobi.jpg' },
  { name: 'Aloo Palak', category: 'indian-main-course', veg: true, price: 170 },
  { name: 'Aloo Methi', category: 'indian-main-course', veg: true, price: 190 },
  { name: 'Mix Vegetable', category: 'indian-main-course', veg: true, price: 170, photo: 'assets/images/menu/dishes/mix-vegetable.jpg' },
  { name: 'Plain Palak', category: 'indian-main-course', veg: true, price: 170, photo: 'assets/images/menu/dishes/palak-sabzi.jpg' },
  { name: 'Green Peas Palak', category: 'indian-main-course', veg: true, price: 190 },
  { name: 'Veg Kolhapuri', category: 'indian-main-course', veg: true, price: 220, photo: 'assets/images/menu/dishes/veg-kolhapuri.jpg' },
  { name: 'Veg Makhanwala', category: 'indian-main-course', veg: true, price: 220 },
  { name: 'Veg Jaipuri', category: 'indian-main-course', veg: true, price: 220 },
  { name: 'Veg Handi', category: 'indian-main-course', veg: true, price: 220 },
  { name: 'Veg Kadai', category: 'indian-main-course', veg: true, price: 200 },
  { name: 'Veg Hyderabadi', category: 'indian-main-course', veg: true, price: 220 },
  { name: 'Veg Kheema', category: 'indian-main-course', veg: true, price: 190 },
  { name: 'Veg Tawa', category: 'indian-main-course', veg: true, price: 240 },
  { name: 'Veg Family Handi', category: 'indian-main-course', veg: true, price: 350 },
  { name: 'Veg Angara', category: 'indian-main-course', veg: true, price: 270 },
  { name: 'Kaju Masala', category: 'indian-main-course', veg: true, price: 240 },
  { name: 'Kaju Curry', category: 'indian-main-course', veg: true, price: 220, photo: 'assets/images/menu/dishes/kaju-curry.jpg' },
  { name: 'Mushroom Masala', category: 'indian-main-course', veg: true, price: 220, photo: 'assets/images/menu/dishes/mushroom-masala.jpg' },
  { name: 'Mushroom Kadai', category: 'indian-main-course', veg: true, price: 250 },
  { name: 'Mushroom Handi', category: 'indian-main-course', veg: true, price: 250 },

  // PANEER (Veg)
  { name: 'Paneer Spl. Savoy', category: 'paneer', veg: true, price: 350, special: true },
  { name: 'Paneer Masala', category: 'paneer', veg: true, price: 220, photo: 'assets/images/menu/dishes/paneer-masala.jpg' },
  { name: 'Paneer Palak', category: 'paneer', veg: true, price: 200, photo: 'assets/images/menu/dishes/paneer-palak.jpg' },
  { name: 'Paneer Mutter', category: 'paneer', veg: true, price: 200, photo: 'assets/images/menu/dishes/paneer-mutter.jpg' },
  { name: 'Paneer Butter Masala', category: 'paneer', veg: true, price: 220 },
  { name: 'Paneer Kolhapuri', category: 'paneer', veg: true, price: 220 },
  { name: 'Paneer Makhanwala', category: 'paneer', veg: true, price: 220 },
  { name: 'Paneer Handi', category: 'paneer', veg: true, price: 220 },
  { name: 'Paneer Kadai', category: 'paneer', veg: true, price: 220 },
  { name: 'Paneer Bhurji', category: 'paneer', veg: true, price: 240, photo: 'assets/images/menu/dishes/paneer-bhurji.jpg' },
  { name: 'Paneer Tikka Masala', category: 'paneer', veg: true, price: 250, photo: 'assets/images/menu/dishes/paneer-tikka-masala.jpg' },
  { name: 'Paneer Tawa', category: 'paneer', veg: true, price: 250 },
  { name: 'Paneer Tufani', category: 'paneer', veg: true, price: 300 },
  { name: 'Paneer Kaju Masala', category: 'paneer', veg: true, price: 280 },
  { name: 'Paneer Laziz', category: 'paneer', veg: true, price: 280 },
  { name: 'Paneer Angara', category: 'paneer', veg: true, price: 300 },
  { name: 'Paneer Chatpata', category: 'paneer', veg: true, price: 280 },
  { name: 'Paneer Family Handi', category: 'paneer', veg: true, price: 370 },

  // DAL (Veg)
  { name: 'Dal Fry', category: 'dal', veg: true, price: 120 },
  { name: 'Dal Fry Butter', category: 'dal', veg: true, price: 130 },
  { name: 'Dal Fry Tadka', category: 'dal', veg: true, price: 170, photo: 'assets/images/menu/dishes/dal-tadka.jpg' },
  { name: 'Dal Palak', category: 'dal', veg: true, price: 160 },
  { name: 'Butter Dal Khichdi', category: 'dal', veg: true, price: 150 },
  { name: 'Dal Khichdi Tadka', category: 'dal', veg: true, price: 170 },

  // ROTI (Veg) [P = Plain, B = Butter]
  { name: 'Chapati', category: 'roti', veg: true, price: { P: 15, B: 18 } },
  { name: 'Tandoori Roti', category: 'roti', veg: true, price: { P: 20, B: 25 }, photo: 'assets/images/menu/dishes/tandoori-roti.jpg' },
  { name: 'Tandoori Naan', category: 'roti', veg: true, price: { B: 40 } },
  { name: 'Kulcha', category: 'roti', veg: true, price: { B: 45 } },
  { name: 'Chapati Paratha', category: 'roti', veg: true, price: { P: 35, B: 45 } },
  { name: 'Garlic Naan', category: 'roti', veg: true, price: { P: 45, B: 50 }, photo: 'assets/images/menu/dishes/garlic-naan.jpg' },

  // BIRYANI & PULAV
  { name: 'Chicken Pulao', category: 'biryani-pulav', veg: false, price: 220 },
  { name: 'Chicken Biryani', category: 'biryani-pulav', veg: false, price: 220, photo: 'assets/images/menu/dishes/chicken-biryani.jpg' },
  { name: 'Chicken Tikka Biryani', category: 'biryani-pulav', veg: false, price: 250 },
  { name: 'Egg Biryani', category: 'biryani-pulav', veg: false, price: 190 },
  { name: 'Egg Pulao', category: 'biryani-pulav', veg: false, price: 190 },
  { name: 'Veg Biryani', category: 'biryani-pulav', veg: true, price: 180 },
  { name: 'Veg Pulao', category: 'biryani-pulav', veg: true, price: 180 },
  { name: 'Biryani Rice', category: 'biryani-pulav', veg: true, price: { H: 110, F: 190 } },
  { name: 'Jeera Rice', category: 'biryani-pulav', veg: true, price: { H: 100, F: 170 } },
  { name: 'Plain Rice', category: 'biryani-pulav', veg: true, price: { H: 90, F: 150 } },
  { name: 'Masala Rice', category: 'biryani-pulav', veg: true, price: { H: 100, F: 180 } },

  // SALAD / PAPAD (Veg)
  { name: 'Papad Fry', category: 'salad-papad', veg: true, price: 25 },
  { name: 'Roasted Papad', category: 'salad-papad', veg: true, price: 20, photo: 'assets/images/menu/dishes/roasted-papad.jpg' },
  { name: 'Fry Masala Papad', category: 'salad-papad', veg: true, price: 40, photo: 'assets/images/menu/dishes/masala-papad.jpg' },

  // SOUPS (Non-Veg)
  { name: 'Chicken Hot & Sour Soup', category: 'soups', veg: false, price: 130, photo: 'assets/images/menu/dishes/chicken-soup.jpg' },
  { name: 'Chicken Manchow Soup', category: 'soups', veg: false, price: 150 },
  { name: 'Chicken Sweet Corn Soup', category: 'soups', veg: false, price: 120 },
  { name: 'Chicken Clear Soup', category: 'soups', veg: false, price: 100 },

  // CHINESE (Non-Veg)
  { name: 'Chicken Chilly Dry', category: 'chinese', veg: false, price: 270, photo: 'assets/images/menu/dishes/chicken-chilly.jpg' },
  { name: 'Chicken Chilly Gravy', category: 'chinese', veg: false, price: 290 },
  { name: 'Chicken Manchurian Dry', category: 'chinese', veg: false, price: 270 },
  { name: 'Chicken Manchurian Gravy', category: 'chinese', veg: false, price: 290 },
  { name: 'Chicken Crispy', category: 'chinese', veg: false, price: 290 },
  { name: 'Chicken Lollipop', category: 'chinese', veg: false, price: 290 },
  { name: 'Schezwan Chicken Lollipop (5 pcs)', category: 'chinese', veg: false, price: 320 },
  { name: 'Chicken Lollipop Gravy (5 pcs)', category: 'chinese', veg: false, price: 320 },
  { name: 'Chicken Fried Rice', category: 'chinese', veg: false, price: 220, photo: 'assets/images/menu/dishes/fried-rice.jpg' },
  { name: 'Egg Fried Rice', category: 'chinese', veg: false, price: 200 },
  { name: 'Chicken Schezwan Fried Rice', category: 'chinese', veg: false, price: 240 },
  { name: 'Chicken Triple Fried Rice', category: 'chinese', veg: false, price: 300 },
  { name: 'Chicken Hakka Noodle', category: 'chinese', veg: false, price: 220, photo: 'assets/images/menu/dishes/hakka-noodles.jpg' },
  { name: 'Chicken Schezwan Hakka Noodle', category: 'chinese', veg: false, price: 250 },

  // CHINESE (Veg)
  { name: 'Veg Crispy', category: 'chinese', veg: true, price: 220 },
  { name: 'Veg Manchurian Dry', category: 'chinese', veg: true, price: 200 },
  { name: 'Paneer 65', category: 'chinese', veg: true, price: 350 },
  { name: 'Paneer Crispy', category: 'chinese', veg: true, price: 320 },
  { name: 'Paneer Chilly', category: 'chinese', veg: true, price: 320 },
  { name: 'Veg Fried Rice', category: 'chinese', veg: true, price: 190 },
  { name: 'Veg Schezwan Fried Rice', category: 'chinese', veg: true, price: 210 },
  { name: 'Veg Triple Fried Rice', category: 'chinese', veg: true, price: 250 },
  { name: 'Veg Hakka Noodle', category: 'chinese', veg: true, price: 210 },
  { name: 'Veg Schezwan Hakka Noodle', category: 'chinese', veg: true, price: 230 },

  // COLD MIX (Veg)
  { name: 'Lassi', category: 'cold-mix', veg: true, price: 80 },
  { name: 'Special Lassi', category: 'cold-mix', veg: true, price: 100, photo: 'assets/images/menu/dishes/special-lassi.jpg' },
  { name: 'Butter Milk', category: 'cold-mix', veg: true, price: 30 },

  // EGG (Non-Veg)
  { name: 'Anda Masala', category: 'egg', veg: false, price: 150 },
  { name: 'Anda Bhurji', category: 'egg', veg: false, price: 110, photo: 'assets/images/menu/dishes/anda-bhurji.jpg' },
  { name: 'Omelette', category: 'egg', veg: false, price: 100 },
  { name: 'Half Fry', category: 'egg', veg: false, price: 100 },
  { name: 'Boiled Egg (2 pcs)', category: 'egg', veg: false, price: 80 },

  // KEEMA (Non-Veg)
  { name: 'Mutton Kheema', category: 'keema', veg: false, price: 160, photo: 'assets/images/menu/dishes/mutton-kheema.jpg' },
  { name: 'Kheema Fry', category: 'keema', veg: false, price: 170 },
  { name: 'Kheema Ghotala', category: 'keema', veg: false, price: 180 },

  // SNACKS (Veg)
  { name: 'Poha', category: 'snacks', veg: true, price: 90, photo: 'assets/images/menu/dishes/poha.jpg' },
  { name: 'Puri Bhaji', category: 'snacks', veg: true, price: 130 },
  { name: 'Aloo Paratha', category: 'snacks', veg: true, price: 120 },
  { name: 'Finger Chips', category: 'snacks', veg: true, price: 110 },

  // DESSERTS (Veg)
  { name: 'Kheer', category: 'desserts', veg: true, price: 80, photo: 'assets/images/menu/dishes/kheer.jpg' },
  { name: 'Custard', category: 'desserts', veg: true, price: 70 },
  { name: 'Setafal', category: 'desserts', veg: true, price: 230 },
  { name: 'Mint Juice', category: 'desserts', veg: true, price: 80 },
  { name: 'Limbu Sarbat', category: 'desserts', veg: true, price: 60 },

  // BEVERAGE (Veg)
  { name: 'Tea', category: 'beverage', veg: true, price: 25 },
  { name: 'Special Tea', category: 'beverage', veg: true, price: 30, photo: 'assets/images/menu/dishes/special-tea.jpg' },
  { name: 'Nescafe', category: 'beverage', veg: true, price: 35 },
  { name: 'Black Tea', category: 'beverage', veg: true, price: 30 },
  { name: 'Hot Milk', category: 'beverage', veg: true, price: 40 },

  // ICE CREAM (Veg) — Scoops, Sticks & Bars, Cup
  { name: 'Kesar Pista', category: 'ice-cream', veg: true, price: 'MRP / At Counter', subGroup: 'Scoops' },
  { name: 'Strawberry', category: 'ice-cream', veg: true, price: 'MRP / At Counter', subGroup: 'Scoops' },
  { name: 'Cassata (cut)', category: 'ice-cream', veg: true, price: 'MRP / At Counter', subGroup: 'Scoops' },
  { name: 'Vanilla', category: 'ice-cream', veg: true, price: 'MRP / At Counter', subGroup: 'Scoops' },
  { name: 'Mango', category: 'ice-cream', veg: true, price: 'MRP / At Counter', subGroup: 'Scoops', photo: 'assets/images/menu/dishes/mango-ice-cream.jpg' },
  { name: 'Butter Scotch', category: 'ice-cream', veg: true, price: 'MRP / At Counter', subGroup: 'Scoops' },
  { name: 'Choco Bar', category: 'ice-cream', veg: true, price: 'MRP / At Counter', subGroup: 'Sticks & Bars' },
  { name: 'Raspberry Kupple', category: 'ice-cream', veg: true, price: 'MRP / At Counter', subGroup: 'Sticks & Bars' },
  { name: 'Mango Kupple', category: 'ice-cream', veg: true, price: 'MRP / At Counter', subGroup: 'Sticks & Bars' },
  { name: 'Orange Stick', category: 'ice-cream', veg: true, price: 'MRP / At Counter', subGroup: 'Sticks & Bars' },
  { name: 'Mango Stick', category: 'ice-cream', veg: true, price: 'MRP / At Counter', subGroup: 'Sticks & Bars' },
  { name: 'Cornetto', category: 'ice-cream', veg: true, price: 'MRP / At Counter', subGroup: 'Sticks & Bars' },
  { name: 'Vanilla (big)', category: 'ice-cream', veg: true, price: 'MRP / At Counter', subGroup: 'Cup' },
  { name: 'Vanilla (small)', category: 'ice-cream', veg: true, price: 'MRP / At Counter', subGroup: 'Cup' }
];

/* ------------------------------------------------------------------
   EvolveX Side Table — central data file.
   Edit dishes, nutrition values, images and scales ONLY here.
   The UI is generated entirely from this file.
   ------------------------------------------------------------------ */

// Image helper. Swap this out (or put full URLs / local paths such as
// "/images/nutrition/paneer-tikka-bowl.jpg" straight into `image`) to
// replace any photo. Local files go in frontend/public/images/nutrition/.
const photo = (id) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=80`;

export const CATEGORIES = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

// Ring fill = value / scale (simple reference maximums, purely visual).
export const RING_SCALE = { calories: 700, protein: 50, weight: 500 };

export const dishes = [
  /* ---------------- Breakfast ---------------- */
  {
    id: 'berry-protein-pancakes',
    name: 'Berry Protein Pancakes',
    image: photo('1567620905732-2d1ec7ab7445'),
    imageAlt: 'Stack of protein pancakes topped with fresh mixed berries',
    calories: 380, protein: 28, weight: 280, prepTime: 20,
    category: 'Breakfast', featured: true, mood: '#c2557a',
    description: 'Oat-and-whey pancakes stacked with mixed berries and a light yogurt drizzle.',
  },
  {
    id: 'avocado-egg-toast',
    name: 'Avocado Egg Toast',
    image: photo('1482049016688-2d3e1b311543'),
    imageAlt: 'Whole-grain toast with smashed avocado and a fried egg',
    calories: 360, protein: 18, weight: 230, prepTime: 10,
    category: 'Breakfast', mood: '#6f9a4d',
    description: 'Seeded whole-grain toast, smashed avocado and a soft egg with chilli flakes.',
  },
  {
    id: 'greek-yogurt-granola-bowl',
    name: 'Greek Yogurt Granola Bowl',
    image: photo('1488477181946-6428a0291777'),
    imageAlt: 'Bowl of Greek yogurt with granola and fresh fruit',
    calories: 310, protein: 22, weight: 300, prepTime: 5,
    category: 'Breakfast', mood: '#d1a64a',
    description: 'Thick high-protein yogurt, crunchy low-sugar granola and seasonal fruit.',
  },
  {
    id: 'spinach-mushroom-frittata',
    name: 'Spinach Mushroom Frittata',
    image: photo('1455619452474-d2be8b1e70cd'),
    imageAlt: 'Baked frittata with spinach and mushrooms',
    calories: 290, protein: 26, weight: 260, prepTime: 25,
    category: 'Breakfast', mood: '#5f8f5a',
    description: 'Baked egg-white frittata packed with spinach, mushrooms and a little feta.',
  },
  {
    id: 'berry-french-toast',
    name: 'Berry French Toast',
    image: photo('1484723091739-30a097e8f929'),
    imageAlt: 'French toast served with berries and powdered sugar',
    calories: 340, protein: 17, weight: 250, prepTime: 15,
    category: 'Breakfast', mood: '#b4503f',
    description: 'Whole-wheat slices soaked in egg and cinnamon, finished with warm berries.',
  },

  /* ---------------- Lunch ---------------- */
  {
    id: 'paneer-tikka-bowl',
    name: 'Paneer Tikka Bowl',
    image: photo('1555939594-58d7cb561ad1'),
    imageAlt: 'Grilled paneer tikka skewers with charred vegetables',
    calories: 420, protein: 28, weight: 350, prepTime: 25,
    category: 'Lunch', featured: true, mood: '#e07a3f',
    description: 'A high-protein vegetarian bowl with paneer and fresh vegetables.',
  },
  {
    id: 'rainbow-chickpea-power-bowl',
    name: 'Rainbow Chickpea Power Bowl',
    image: photo('1512621776951-a57141f2eefd'),
    imageAlt: 'Colourful bowl of chickpeas, greens and raw vegetables',
    calories: 450, protein: 19, weight: 380, prepTime: 20,
    category: 'Lunch', mood: '#4fae7a',
    description: 'Roasted chickpeas, crunchy vegetables and a lemon-tahini dressing.',
  },
  {
    id: 'grilled-chicken-quinoa-bowl',
    name: 'Grilled Chicken Quinoa Bowl',
    image: photo('1546069901-ba9599a7e63c'),
    imageAlt: 'Healthy bowl of grilled chicken, quinoa and fresh vegetables',
    calories: 480, protein: 36, weight: 400, prepTime: 30,
    category: 'Lunch', mood: '#8fa84a',
    description: 'Lean grilled chicken over fluffy quinoa with greens and a herb yogurt sauce.',
  },
  {
    id: 'dal-tadka-brown-rice',
    name: 'Dal Tadka & Brown Rice',
    image: photo('1565557623262-b51c2513a641'),
    imageAlt: 'Bowl of spiced lentil dal served with rice',
    calories: 440, protein: 21, weight: 420, prepTime: 30,
    category: 'Lunch', mood: '#d49a2c',
    description: 'Slow-tempered yellow lentils with cumin and garlic over wholesome brown rice.',
  },
  {
    id: 'egg-greens-cobb-salad',
    name: 'Egg & Greens Cobb Salad',
    image: photo('1540189549336-e6e99c3679fe'),
    imageAlt: 'Fresh salad with boiled egg, greens and vegetables',
    calories: 390, protein: 27, weight: 340, prepTime: 15,
    category: 'Lunch', mood: '#7da34f',
    description: 'Crisp greens, boiled eggs, cucumber and tomato with a light mustard dressing.',
  },

  /* ---------------- Dinner ---------------- */
  {
    id: 'lemon-herb-salmon',
    name: 'Lemon Herb Salmon',
    image: photo('1467003909585-2f8a72700288'),
    imageAlt: 'Pan-seared salmon fillet with herbs and vegetables',
    calories: 460, protein: 36, weight: 320, prepTime: 25,
    category: 'Dinner', featured: true, mood: '#e0825a',
    description: 'Seared salmon with lemon and herbs, served on seasonal greens.',
  },
  {
    id: 'chicken-tikka-masala-cauli-rice',
    name: 'Chicken Tikka Masala & Cauli Rice',
    image: photo('1603894584373-5ac82b2ae398'),
    imageAlt: 'Creamy chicken tikka masala curry in a bowl',
    calories: 430, protein: 34, weight: 380, prepTime: 35,
    category: 'Dinner', mood: '#c8602e',
    description: 'A lighter tikka masala with tender chicken, served over cauliflower rice.',
  },
  {
    id: 'lentil-vegetable-soup',
    name: 'Lentil Vegetable Soup',
    image: photo('1547592180-85f173990554'),
    imageAlt: 'Warm bowl of lentil and vegetable soup',
    calories: 260, protein: 15, weight: 400, prepTime: 30,
    category: 'Dinner', mood: '#b5772f',
    description: 'A warming, fibre-rich soup of red lentils, carrots and tomato.',
  },
  {
    id: 'whole-wheat-tomato-basil-pasta',
    name: 'Whole-Wheat Tomato Basil Pasta',
    image: photo('1473093295043-cdd812d0e601'),
    imageAlt: 'Whole-wheat pasta with tomato sauce and basil',
    calories: 410, protein: 16, weight: 330, prepTime: 20,
    category: 'Dinner', mood: '#c2432f',
    description: 'Slow-cooked tomato and basil over whole-wheat pasta with a little parmesan.',
  },
  {
    id: 'herb-chicken-roasted-vegetables',
    name: 'Herb Chicken & Roasted Vegetables',
    image: photo('1504674900247-0877df9cc836'),
    imageAlt: 'Roasted herb chicken with a plate of roasted vegetables',
    calories: 420, protein: 40, weight: 360, prepTime: 35,
    category: 'Dinner', mood: '#a3753a',
    description: 'Oven-roasted herb chicken with a tray of caramelised seasonal vegetables.',
  },

  /* ---------------- Snacks ---------------- */
  {
    id: 'green-protein-smoothie-bowl',
    name: 'Green Protein Smoothie Bowl',
    image: photo('1590301157890-4810ed352733'),
    imageAlt: 'Green smoothie bowl topped with fruit, seeds and granola',
    calories: 260, protein: 20, weight: 320, prepTime: 8,
    category: 'Snacks', featured: true, mood: '#4fae7a',
    description: 'Spinach, banana and protein blended thick, topped with seeds and fruit.',
  },
  {
    id: 'berry-nut-yogurt-parfait',
    name: 'Berry Nut Yogurt Parfait',
    image: photo('1511690743698-d9d85f2fbf38'),
    imageAlt: 'Yogurt parfait layered with berries and nuts',
    calories: 220, protein: 12, weight: 180, prepTime: 5,
    category: 'Snacks', mood: '#8b5fa8',
    description: 'Layers of creamy yogurt, mixed berries and toasted almonds.',
  },
  {
    id: 'veggie-hummus-plate',
    name: 'Veggie Hummus Plate',
    image: photo('1498837167922-ddd27525d352'),
    imageAlt: 'Plate of fresh vegetables served with hummus',
    calories: 190, protein: 8, weight: 200, prepTime: 10,
    category: 'Snacks', mood: '#6ea35b',
    description: 'Crunchy carrot, cucumber and pepper sticks with smooth garlic hummus.',
  },
  {
    id: 'sprout-chaat-cup',
    name: 'Sprout Chaat Cup',
    image: photo('1476224203421-9ac39bcb3327'),
    imageAlt: 'Fresh sprout and vegetable salad in a bowl',
    calories: 170, protein: 11, weight: 190, prepTime: 10,
    category: 'Snacks', mood: '#7c9e45',
    description: 'Sprouted moong, onion, tomato and lime with a pinch of chaat masala.',
  },
  {
    id: 'overnight-oats-fruit',
    name: 'Overnight Oats & Fruit',
    image: photo('1495214783159-3503fd1b572d'),
    imageAlt: 'Jar of overnight oats topped with fresh fruit',
    calories: 300, protein: 14, weight: 250, prepTime: 5,
    category: 'Snacks', mood: '#c98a4b',
    description: 'Oats soaked overnight in milk and chia, finished with fresh fruit.',
  },
];

export default dishes;

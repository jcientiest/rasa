require('dotenv').config();
const mongoose = require('mongoose');
const Recipe   = require('../models/Recipe');
const User     = require('../models/User');
const connectDB = require('../config/db');

const seed = async () => {
  await connectDB();

  // Create a seed admin user if not exists
  let admin = await User.findOne({ email: 'ra@rasa.com' });
  if (!admin) {
    admin = await User.create({
      name:     'RA',
      username: 'ra_rasa',
      email:    'ra@rasa.com',
      password: 'rasa1234',
      role:     'admin',
      isVerifiedChef: true,
    });
    console.log('✅ Admin user created: ra@rasa.com / rasa1234');
  }

  // Clear existing seed recipes
  await Recipe.deleteMany({ author: admin._id });

  const recipes = [
    {
      title:        'Dal Tadka',
      description:  'Yellow lentils tempered with ghee, cumin, garlic and dried red chillies. A cornerstone of Indian home cooking.',
      author:       admin._id,
      cuisine:      'Indian',
      region:       'Punjab, North India',
      category:     'dinner',
      dietType:     ['vegetarian', 'glutenFree'],
      prepTime:     20,
      cookTime:     25,
      baseServings: 4,
      difficulty:   'easy',
      defaultSpiceLevel: 'medium',
      spiceLevelNotes: {
        mild:   'Only ½ tsp cumin, no dried red chillies. Mild and comforting.',
        medium: 'Standard recipe — balanced heat.',
        spicy:  '2 green chillies added. Dried chillies doubled. A fiery Punjabi tadka.',
      },
      ingredients: [
        {
          name: 'Yellow Lentils (Toor Dal)', baseQty: 200, unit: 'g',
          pricePerBase: 30, isSpice: false, category: 'grain',
          substitutes: [{ name: 'Red Lentils (Masoor Dal)', note: 'Faster cook time, slightly different texture' }],
        },
        {
          name: 'Ghee', baseQty: 2, unit: 'tbsp',
          pricePerBase: 20, isSpice: false, category: 'oil',
          substitutes: [{ name: 'Unsalted Butter', note: 'Similar richness' }, { name: 'Coconut Oil', note: 'Vegan substitute' }],
        },
        {
          name: 'Cumin Seeds', baseQty: 1, unit: 'tsp',
          pricePerBase: 4, isSpice: true, category: 'spice',
          spiceVariants: {
            mild:   { qty: 0.5, extraIngredients: [] },
            medium: { qty: 1,   extraIngredients: [] },
            spicy:  { qty: 1.5, extraIngredients: ['1 tsp mustard seeds'] },
          },
          substitutes: [],
        },
        {
          name: 'Garlic Cloves', baseQty: 4, unit: 'cloves',
          pricePerBase: 6, isSpice: false, category: 'produce',
          substitutes: [{ name: 'Garlic Powder', note: '½ tsp per 2 cloves' }],
        },
        {
          name: 'Dried Red Chillies', baseQty: 3, unit: 'pcs',
          pricePerBase: 3, isSpice: true, category: 'spice',
          spiceVariants: {
            mild:   { qty: 0, extraIngredients: [] },
            medium: { qty: 3, extraIngredients: [] },
            spicy:  { qty: 6, extraIngredients: ['2 green chillies, slit'] },
          },
          substitutes: [{ name: 'Chilli Flakes', note: '¼ tsp per dried chilli' }],
        },
        {
          name: 'Tomatoes', baseQty: 2, unit: 'medium',
          pricePerBase: 14, isSpice: false, category: 'produce',
          substitutes: [{ name: 'Canned Crushed Tomatoes', note: '200g per 2 fresh tomatoes' }],
        },
        {
          name: 'Turmeric Powder', baseQty: 0.5, unit: 'tsp',
          pricePerBase: 2, isSpice: true, category: 'spice',
          substitutes: [],
        },
        {
          name: 'Fresh Coriander', baseQty: 1, unit: 'bunch',
          pricePerBase: 5, isSpice: false, category: 'produce',
          substitutes: [{ name: 'Fresh Parsley', note: 'Milder flavour' }],
        },
      ],
      steps: [
        { stepNumber: 1, title: 'Soak lentils', description: 'Wash and soak lentils for 20 minutes. Drain.', timerSeconds: 1200, tip: 'Soaking reduces cooking time and improves nutrient absorption.' },
        { stepNumber: 2, title: 'Pressure cook', description: 'Add lentils, 3 cups water, turmeric and salt. Cook for 3 whistles. Mash lightly.', timerSeconds: 1500, tip: null },
        { stepNumber: 3, title: 'Make tadka', description: 'Heat ghee. Add cumin seeds — let splutter. Add garlic until golden. Add dried chillies.', timerSeconds: 240, tip: 'High heat extracts maximum flavour. The tadka is the soul of this dish.' },
        { stepNumber: 4, title: 'Add tomatoes', description: 'Add chopped tomatoes to tadka. Cook 5–7 minutes until oil separates.', timerSeconds: 420, tip: null },
        { stepNumber: 5, title: 'Combine and finish', description: 'Pour tadka over lentils. Simmer 5 minutes. Adjust salt. Garnish with coriander.', timerSeconds: 300, tip: 'Squeeze half a lemon before serving for brightness.' },
      ],
      nutrition:    { calories: 280, protein: 18, carbs: 42, fat: 6, fiber: 8 },
      videos:       [{ youtubeId: 'Fh9rYMMiWSI', title: 'Traditional Dal Tadka', duration: '8:24' }],
      tags:         ['dal', 'lentils', 'indian', 'highprotein', 'glutenfree'],
      ratingsAvg:   4.8, ratingsCount: 2847,
    },
    {
      title:        'Shakshuka',
      description:  'Eggs poached in a spiced tomato and pepper sauce. Simple, vibrant, globally beloved.',
      author:       admin._id,
      cuisine:      'Middle Eastern',
      region:       'Israel / Tunisia',
      category:     'breakfast',
      dietType:     ['vegetarian'],
      prepTime:     10, cookTime: 20,
      baseServings: 2, difficulty: 'easy',
      defaultSpiceLevel: 'medium',
      spiceLevelNotes: {
        mild:   'No chilli. Just sweet paprika and cumin. Gentle and crowd-friendly.',
        medium: 'Standard spice balance — a little kick, mostly warm.',
        spicy:  'Harissa paste added. Fresh green chilli in the sauce.',
      },
      ingredients: [
        { name: 'Eggs', baseQty: 4, unit: 'large', pricePerBase: 28, isSpice: false, category: 'protein', substitutes: [{ name: 'Firm Tofu', note: 'Cube and add with sauce — fully vegan' }] },
        { name: 'Canned Tomatoes', baseQty: 400, unit: 'g', pricePerBase: 35, isSpice: false, category: 'produce', substitutes: [{ name: 'Fresh Ripe Tomatoes', note: '3 large, chopped' }] },
        { name: 'Red Bell Pepper', baseQty: 1, unit: 'large', pricePerBase: 30, isSpice: false, category: 'produce', substitutes: [] },
        { name: 'Onion', baseQty: 1, unit: 'medium', pricePerBase: 8, isSpice: false, category: 'produce', substitutes: [] },
        { name: 'Garlic', baseQty: 3, unit: 'cloves', pricePerBase: 5, isSpice: false, category: 'produce', substitutes: [] },
        {
          name: 'Cumin', baseQty: 1, unit: 'tsp', pricePerBase: 4, isSpice: true, category: 'spice',
          spiceVariants: { mild: { qty: 0.5 }, medium: { qty: 1 }, spicy: { qty: 1.5, extraIngredients: ['1 tbsp harissa paste', '1 green chilli, sliced'] } },
          substitutes: [],
        },
        { name: 'Paprika', baseQty: 1, unit: 'tsp', pricePerBase: 5, isSpice: true, category: 'spice', substitutes: [{ name: 'Smoked Paprika', note: 'Deeper smoky flavour' }] },
        { name: 'Olive Oil', baseQty: 2, unit: 'tbsp', pricePerBase: 18, isSpice: false, category: 'oil', substitutes: [] },
      ],
      steps: [
        { stepNumber: 1, title: 'Sauté aromatics', description: 'Heat olive oil. Cook diced onion and pepper 6–8 minutes until softened.', timerSeconds: 480, tip: 'Use a cast iron pan for even heat.' },
        { stepNumber: 2, title: 'Add spices', description: 'Add garlic, cumin, paprika. Stir 1 minute until fragrant.', timerSeconds: 60, tip: null },
        { stepNumber: 3, title: 'Build sauce', description: 'Pour in tomatoes. Season. Simmer 10 minutes until thickened.', timerSeconds: 600, tip: null },
        { stepNumber: 4, title: 'Poach eggs', description: 'Create 4 wells in sauce. Crack in eggs. Cover and cook.', timerSeconds: 360, tip: 'Runny yolks: 5–6 min. Fully set: 8–10 min.' },
        { stepNumber: 5, title: 'Serve', description: 'Serve from the pan with crusty bread and fresh herbs.', timerSeconds: 0, tip: null },
      ],
      nutrition:  { calories: 240, protein: 14, carbs: 18, fat: 12, fiber: 4 },
      videos:     [{ youtubeId: 'cNiLvkbqNXo', title: 'Classic Shakshuka', duration: '6:40' }],
      tags:       ['eggs', 'tomato', 'middleeastern', 'breakfast', 'highprotein'],
      ratingsAvg: 4.7, ratingsCount: 3921,
    },
    {
      title: 'Falafel', description: 'Crispy chickpea and herb fritters with tahini. Ancient street food. High protein. Fully vegan.',
      author: admin._id, cuisine: 'Lebanese', region: 'Lebanon / Middle East',
      category: 'snack', dietType: ['vegan', 'vegetarian', 'glutenFree'],
      prepTime: 20, cookTime: 15, baseServings: 4, difficulty: 'medium',
      defaultSpiceLevel: 'medium',
      spiceLevelNotes: {
        mild:   'No cumin or coriander powder. Herb-forward and light.',
        medium: 'Classic spice balance — cumin, coriander, a little pepper.',
        spicy:  'Cayenne added. Fresh jalapeño blended in with chickpeas.',
      },
      ingredients: [
        { name: 'Dried Chickpeas (soaked)', baseQty: 250, unit: 'g', pricePerBase: 30, isSpice: false, category: 'protein', substitutes: [{ name: 'NEVER use canned', note: 'They make mushy falafel that falls apart when frying' }] },
        { name: 'Fresh Parsley', baseQty: 1, unit: 'cup', pricePerBase: 10, isSpice: false, category: 'produce', substitutes: [] },
        { name: 'Fresh Coriander', baseQty: 0.5, unit: 'cup', pricePerBase: 8, isSpice: false, category: 'produce', substitutes: [] },
        { name: 'Onion', baseQty: 1, unit: 'small', pricePerBase: 6, isSpice: false, category: 'produce', substitutes: [] },
        { name: 'Garlic', baseQty: 4, unit: 'cloves', pricePerBase: 6, isSpice: false, category: 'produce', substitutes: [] },
        {
          name: 'Cumin', baseQty: 1, unit: 'tsp', pricePerBase: 4, isSpice: true, category: 'spice',
          spiceVariants: { mild: { qty: 0 }, medium: { qty: 1 }, spicy: { qty: 1.5, extraIngredients: ['½ tsp cayenne pepper', '1 jalapeño'] } },
          substitutes: [],
        },
        { name: 'Coriander Powder', baseQty: 1, unit: 'tsp', pricePerBase: 4, isSpice: true, category: 'spice', substitutes: [] },
        { name: 'Oil for frying', baseQty: 500, unit: 'ml', pricePerBase: 50, isSpice: false, category: 'oil', substitutes: [{ name: 'Oven baking', note: 'Brush with oil, bake at 200°C for 25 min — healthier option' }] },
      ],
      steps: [
        { stepNumber: 1, title: 'Soak chickpeas', description: 'Soak dried chickpeas in double the water for at least 12 hours.', timerSeconds: 0, tip: 'Most critical step. Canned chickpeas = mushy falafel.' },
        { stepNumber: 2, title: 'Blend with herbs', description: 'Pulse soaked chickpeas with parsley, coriander, onion, garlic and spices. Do not over-blend — keep texture.', timerSeconds: 180, tip: null },
        { stepNumber: 3, title: 'Rest mixture', description: 'Refrigerate mixture 30 minutes. Add flour if too wet.', timerSeconds: 1800, tip: 'Resting helps hold shape during frying.' },
        { stepNumber: 4, title: 'Shape and fry', description: 'Form balls with wet hands. Fry at 175°C for 3–4 minutes per side until deep golden.', timerSeconds: 240, tip: 'Oil temp is critical. Too low = soggy. Too high = burnt outside, raw inside.' },
        { stepNumber: 5, title: 'Serve', description: 'Drain on paper towels. Serve with tahini, pita, tomato, cucumber and pickles.', timerSeconds: 0, tip: null },
      ],
      nutrition:  { calories: 320, protein: 16, carbs: 38, fat: 12, fiber: 10 },
      videos:     [{ youtubeId: 'sAXl18g0JMk', title: 'Lebanese Falafel from Scratch', duration: '11:30' }],
      tags:       ['falafel', 'chickpeas', 'vegan', 'highprotein', 'lebanese', 'streetfood'],
      ratingsAvg: 4.9, ratingsCount: 5672,
    },
  ];

  await Recipe.insertMany(recipes);
  console.log(`✅ ${recipes.length} recipes seeded.`);

  mongoose.connection.close();
  console.log('✅ Seed complete. Connection closed.');
};

seed().catch(err => { console.error(err); process.exit(1); });

// scripts/seed-lessons.js
require('dotenv').config();
const mongoose = require('mongoose');
const Lesson = require('../models/Lesson');

const LESSONS = [
  {
    title: 'Basics 1',
    description: 'Greetings and essentials',
    order: 1,
    level: 1,
    xpReward: 20,
    gemReward: 5,
    vocabulary: [
      { english: 'Hello', spanish: 'Hola' },
      { english: 'Goodbye', spanish: 'Adiós' },
      { english: 'Thank you', spanish: 'Gracias' },
    ],
    questions: [
      {
        type: 'multiple-choice',
        question: 'How do you say "Hello" in Spanish?',
        example: 'Hello, how are you?',
        options: [
          { text: 'Hola', correct: true },
          { text: 'Adiós', correct: false },
          { text: 'Gracias', correct: false },
          { text: 'Por favor', correct: false },
        ],
      },
      {
        type: 'translation',
        question: 'Translate to Spanish: "Thank you"',
        example: 'Thank you for your help.',
        correctAnswer: 'Gracias',
      },
    ],
  },
  {
    title: 'Basics 2',
    description: 'Common phrases',
    order: 2,
    level: 1,
    xpReward: 20,
    gemReward: 5,
    vocabulary: [
      { english: 'Please', spanish: 'Por favor' },
      { english: 'Yes', spanish: 'Sí' },
      { english: 'No', spanish: 'No' },
    ],
    questions: [
      {
        type: 'multiple-choice',
        question: 'What does "Sí" mean?',
        example: 'Sí, gracias.',
        options: [
          { text: 'Yes', correct: true },
          { text: 'No', correct: false },
          { text: 'Maybe', correct: false },
          { text: 'Please', correct: false },
        ],
      },
      {
        type: 'translation',
        question: 'Translate to Spanish: "Please"',
        correctAnswer: 'Por favor',
      },
    ],
  },
  {
    title: 'Food',
    description: 'Restaurant vocabulary',
    order: 3,
    level: 2,
    xpReward: 25,
    gemReward: 10,
    vocabulary: [
      { english: 'Water', spanish: 'Agua' },
      { english: 'Bread', spanish: 'Pan' },
      { english: 'Coffee', spanish: 'Café' },
    ],
    questions: [
      {
        type: 'multiple-choice',
        question: 'How do you say "Water" in Spanish?',
        options: [
          { text: 'Agua', correct: true },
          { text: 'Pan', correct: false },
          { text: 'Café', correct: false },
          { text: 'Leche', correct: false },
        ],
      },
      {
        type: 'match-pairs',
        question: 'Match the food words',
        pairs: [
          { english: 'Water', spanish: 'Agua' },
          { english: 'Bread', spanish: 'Pan' },
          { english: 'Coffee', spanish: 'Café' },
        ],
      },
    ],
  },
  {
    title: 'Travel',
    description: 'Directions and transportation',
    order: 4,
    level: 2,
    xpReward: 25,
    gemReward: 10,
    vocabulary: [
      { english: 'Airport', spanish: 'Aeropuerto' },
      { english: 'Train station', spanish: 'Estación de tren' },
      { english: 'Taxi', spanish: 'Taxi' },
      { english: 'Map', spanish: 'Mapa' },
    ],
    questions: [
      {
        type: 'multiple-choice',
        question: 'How do you say "Airport" in Spanish?',
        example: 'I need to go to the airport.',
        options: [
          { text: 'Aeropuerto', correct: true },
          { text: 'Aeroplano', correct: false },
          { text: 'Avión', correct: false },
          { text: 'Terminal', correct: false },
        ],
      },
      {
        type: 'translation',
        question: 'Translate to Spanish: "Where is the train station?"',
        example: 'This phrase is useful when traveling.',
        correctAnswer: '¿Dónde está la estación de tren?',
      },
      {
        type: 'match-pairs',
        question: 'Match the travel words',
        pairs: [
          { english: 'Airport', spanish: 'Aeropuerto' },
          { english: 'Map', spanish: 'Mapa' },
          { english: 'Taxi', spanish: 'Taxi' },
        ],
      },
    ],
  },
  {
    title: 'Family',
    description: 'Family members',
    order: 5,
    level: 2,
    xpReward: 25,
    gemReward: 10,
    vocabulary: [
      { english: 'Mother', spanish: 'Madre' },
      { english: 'Father', spanish: 'Padre' },
      { english: 'Brother', spanish: 'Hermano' },
      { english: 'Sister', spanish: 'Hermana' },
    ],
    questions: [
      {
        type: 'multiple-choice',
        question: 'How do you say "Mother" in Spanish?',
        options: [
          { text: 'Madre', correct: true },
          { text: 'Padre', correct: false },
          { text: 'Hermana', correct: false },
          { text: 'Hermano', correct: false },
        ],
      },
      {
        type: 'translation',
        question: 'Translate to Spanish: "Brother"',
        correctAnswer: 'Hermano',
      },
    ],
  },
  {
    title: 'Shopping',
    description: 'Store vocabulary',
    order: 6,
    level: 3,
    xpReward: 30,
    gemReward: 15,
    vocabulary: [
      { english: 'Money', spanish: 'Dinero' },
      { english: 'Store', spanish: 'Tienda' },
      { english: 'Price', spanish: 'Precio' },
    ],
    questions: [
      {
        type: 'multiple-choice',
        question: 'What does "Dinero" mean?',
        options: [
          { text: 'Money', correct: true },
          { text: 'Store', correct: false },
          { text: 'Price', correct: false },
          { text: 'Bag', correct: false },
        ],
      },
      {
        type: 'translation',
        question: 'Translate to Spanish: "Store"',
        correctAnswer: 'Tienda',
      },
    ],
  },
];

async function seed() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI missing in .env');
    }

    // Use the database name from MONGO_URI instead of hardcoding DUOLINGO.
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log('✅ MongoDB connected');

    // Mevcut dersleri sil (temiz seed)
    const deleted = await Lesson.deleteMany({});
    console.log(`🗑️  Deleted ${deleted.deletedCount} old lessons`);

    // Yeni dersleri ekle
    const created = await Lesson.insertMany(LESSONS);
    console.log(`✅ Inserted ${created.length} lessons:`);
    created.forEach((l) => {
      console.log(`   ${l.order}. ${l.title} (${l.questions.length} soru)`);
    });

    await mongoose.disconnect();
    console.log('👋 Done');
    process.exit(0);
  } catch (e) {
    console.error('❌ Seed error:', e);
    process.exit(1);
  }
}

seed();
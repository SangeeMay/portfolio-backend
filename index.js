import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { Contact } from './models/Contact.js';
import { Item } from './models/Item.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

const configuredOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: [
      ...configuredOrigins,
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:8080',
      'http://127.0.0.1:8080',
    ],
  })
);

app.use(express.json());

// Connect to MongoDB when a valid MONGODB_URI is configured
const mongoUri = process.env.MONGODB_URI?.trim();
const hasRealMongoUri =
  Boolean(mongoUri) &&
  (mongoUri.startsWith('mongodb://') || mongoUri.startsWith('mongodb+srv://'));

if (hasRealMongoUri) {
  mongoose
    .connect(mongoUri)
    .then(() => console.log('Connected to MongoDB'))
    .catch((err) => console.error('MongoDB connection error:', err.message));
} else {
  console.warn(
    'MONGODB_URI not configured yet in backend/.env — running with in-memory fallback.'
  );
}

const isMongoReady = () => mongoose.connection.readyState === 1;

// In-memory fallback arrays (used only when MongoDB is not connected)
const memoryItems = [
  { id: 1, title: 'First Item' },
  { id: 2, title: 'Second Item' },
];
const memoryContacts = [];

// 1. Health-check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Backend is running!',
    database: isMongoReady() ? 'mongodb' : 'in-memory',
  });
});

// 2. GET all items
app.get('/api/items', async (req, res) => {
  try {
    if (isMongoReady()) {
      const items = await Item.find().sort({ createdAt: -1 }).lean();
      return res.json(items);
    }
    return res.json(memoryItems);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// 3. POST a new item
app.post('/api/items', async (req, res) => {
  try {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const finalTitle = title || 'Untitled Item';

    if (isMongoReady()) {
      const created = await Item.create({ title: finalTitle });
      return res.status(201).json(created);
    }

    const newItem = { id: memoryItems.length + 1, title: finalTitle };
    memoryItems.push(newItem);
    return res.status(201).json(newItem);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// 4. GET contact submissions (useful for verifying saved records)
app.get('/api/contacts', async (req, res) => {
  try {
    if (isMongoReady()) {
      const contacts = await Contact.find().sort({ createdAt: -1 }).lean();
      return res.json(contacts);
    }
    return res.json(memoryContacts);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// 5. POST contact form submission
app.post('/api/contact', async (req, res) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

    if (name.length < 2) {
      return res.status(400).json({ success: false, message: 'Name must be at least 2 characters.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }
    if (subject && subject.length < 3) {
      return res.status(400).json({ success: false, message: 'Subject must be at least 3 characters.' });
    }
    if (message.length < 10) {
      return res.status(400).json({ success: false, message: 'Message must be at least 10 characters.' });
    }

    if (isMongoReady()) {
      const saved = await Contact.create({ name, email, subject, message });
      console.log('Saved contact submission to MongoDB:', saved._id);
      return res.status(201).json({
        success: true,
        message: 'Message received and saved!',
        id: saved._id,
      });
    }

    const record = {
      id: memoryContacts.length + 1,
      name,
      email,
      subject,
      message,
      createdAt: new Date().toISOString(),
    };
    memoryContacts.push(record);
    console.log('Saved contact submission (in-memory):', { name, email, subject });
    return res.status(201).json({
      success: true,
      message: 'Message received!',
      id: record.id,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/', (req, res) => {
  res.status(200).send('Backend server is active and running!');
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

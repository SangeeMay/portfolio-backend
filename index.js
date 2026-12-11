import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;
app.use(
  cors({
    origin: [
      'https://portfolio-frontend-omega-sable.vercel.app',
      process.env.FRONTEND_URL,
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:8080',
      'http://127.0.0.1:8080',
    ].filter(Boolean),
  })
);app.use(express.json());

// In-memory sample data
const items = [
  { id: 1, title: 'First Item' },
  { id: 2, title: 'Second Item' },
];

// 1. Health-check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Backend is running!' });
});

// 2. GET all items
app.get('/api/items', (req, res) => {
  res.json(items);
});

// 3. POST a new item
app.post('/api/items', (req, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const newItem = {
    id: items.length + 1,
    title: title || 'Untitled Item',
  };
  items.push(newItem);
  res.status(201).json(newItem);
});

// 4. Receive contact form submissions
app.post('/api/contact', (req, res) => {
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

  console.log('New contact submission:', { name, email, subject, message });
  return res.status(201).json({ success: true, message: 'Message received!' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

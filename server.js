const express = require('express');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const bodyParser = require('body-parser');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = 'streamflix-secret-key'; // In production, use environment variables

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, './')));

// Add CORS headers
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

// Create users table if it doesn't exist
db.query(`
  CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    fullname VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`, (err) => {
  if (err) {
    console.error('Error creating users table:', err);
  } else {
    console.log('Users table ready');
  }
});

// Create support_tickets table if it doesn't exist
db.query(`
  CREATE TABLE IF NOT EXISTS support_tickets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    fullname VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL,
    issue_type ENUM('account', 'billing', 'streaming', 'content', 'technical', 'other') NOT NULL,
    device VARCHAR(50),
    description TEXT NOT NULL,
    status ENUM('new', 'in_progress', 'resolved', 'closed') DEFAULT 'new',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    user_id INT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
  )
`, (err) => {
  if (err) {
    console.error('Error creating support_tickets table:', err);
  } else {
    console.log('Support tickets table ready');
  }
});

// Create contact_messages table if it doesn't exist
db.query(`
  CREATE TABLE IF NOT EXISTS contact_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    fullname VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL,
    subject ENUM('general', 'support', 'billing', 'feedback', 'partnership') NOT NULL,
    message TEXT NOT NULL,
    status ENUM('new', 'read', 'replied') DEFAULT 'new',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`, (err) => {
  if (err) {
    console.error('Error creating contact_messages table:', err);
  } else {
    console.log('Contact messages table ready');
  }
});

// Create subscription_plans table if it doesn't exist
db.query(`
  CREATE TABLE IF NOT EXISTS subscription_plans (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    price DECIMAL(6,2) NOT NULL,
    description TEXT,
    features TEXT
  )
`, (err) => {
  if (err) {
    console.error('Error creating subscription_plans table:', err);
  } else {
    console.log('Subscription plans table ready');
    
    // Check if we need to insert default plans
    db.query('SELECT * FROM subscription_plans', (err, results) => {
      if (err) {
        console.error('Error checking subscription plans:', err);
      } else if (results.length === 0) {
        // Insert default plans
        const defaultPlans = [
          {
            name: 'Basic',
            price: 9.99,
            description: 'Basic streaming plan',
            features: 'HD Available, Watch on 1 Device, Unlimited Movies & TV Shows'
          },
          {
            name: 'Premium',
            price: 14.99,
            description: 'Premium streaming plan',
            features: 'Ultra HD Available, Watch on 2 Devices, Unlimited Movies & TV Shows'
          },
          {
            name: 'Ultimate',
            price: 19.99,
            description: 'Ultimate streaming plan',
            features: '4K + HDR Available, Watch on 4 Devices, Unlimited Movies & TV Shows'
          }
        ];
        
        defaultPlans.forEach((plan, index) => {
          db.query(
            'INSERT INTO subscription_plans (name, price, description, features) VALUES (?, ?, ?, ?)',
            [plan.name, plan.price, plan.description, plan.features],
            (err) => {
              if (err) {
                console.error(`Error inserting plan ${plan.name}:`, err);
              } else {
                console.log(`Plan ${plan.name} inserted successfully`);
              }
            }
          );
        });
      }
    });
  }
});

// Create user_subscriptions table if it doesn't exist
db.query(`
  CREATE TABLE IF NOT EXISTS user_subscriptions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    plan_id INT NOT NULL,
    status ENUM('active', 'cancelled', 'expired') DEFAULT 'active',
    start_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    end_date TIMESTAMP NULL,
    payment_method VARCHAR(50),
    last_four VARCHAR(4),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (plan_id) REFERENCES subscription_plans(id)
  )
`, (err) => {
  if (err) {
    console.error('Error creating user_subscriptions table:', err);
  } else {
    console.log('User subscriptions table ready');
  }
});

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/login.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'login.html'));
});

app.get('/signup.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'signup.html'));
});

app.get('/dashboard.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'dashboard.html'));
});

app.get('/subscribe.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'subscribe.html'));
});

app.get('/subscription-success.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'subscription-success.html'));
});

// API Routes
app.post('/signup', async (req, res) => {
  const { fullname, email, password } = req.body;
  
  // Log the request body
  console.log('Signup request received:', { fullname, email });
  
  // Validate input
  if (!fullname || !email || !password) {
    console.log('Missing required fields');
    return res.status(400).json({ message: 'All fields are required' });
  }
  
  try {
    // Check if user already exists
    db.query('SELECT * FROM users WHERE email = ?', [email], async (err, results) => {
      if (err) {
        console.error('Database error during user check:', err);
        return res.status(500).json({ message: 'Server error' });
      }
      
      if (results.length > 0) {
        console.log('Email already registered:', email);
        return res.status(400).json({ message: 'Email already registered' });
      }
      
      try {
        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        
        // Insert new user
        db.query(
          'INSERT INTO users (fullname, email, password) VALUES (?, ?, ?)',
          [fullname, email, hashedPassword],
          (err, result) => {
            if (err) {
              console.error('Error inserting user:', err);
              return res.status(500).json({ message: 'Server error' });
            }
            
            console.log('User registered successfully:', email);
            res.status(201).json({ message: 'User registered successfully' });
          }
        );
      } catch (hashError) {
        console.error('Password hashing error:', hashError);
        return res.status(500).json({ message: 'Server error' });
      }
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/login', (req, res) => {
  const { email, password } = req.body;
  
  // Validate input
  if (!email || !password) {
    return res.status(400).json({ message: 'All fields are required' });
  }
  
  // Find user by email
  db.query('SELECT * FROM users WHERE email = ?', [email], async (err, results) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ message: 'Server error' });
    }
    
    if (results.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    
    const user = results[0];
    
    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    
    // Create JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: '1d' }
    );
    
    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        fullname: user.fullname,
        email: user.email
      }
    });
  });
});

// Get subscription plans
app.get('/api/plans', (req, res) => {
  db.query('SELECT * FROM subscription_plans', (err, results) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ message: 'Server error' });
    }
    
    res.json({ plans: results });
  });
});

// Middleware to authenticate JWT token
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    console.log('No token provided in request');
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    console.error('Token verification error:', err.message);
    return res.status(403).json({ message: 'Invalid or expired token', error: err.message });
  }
}

// Handle subscription creation
app.post('/subscribe', (req, res) => {
  // Get the token if present
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  // Log headers to help debug
  console.log('Request headers:', req.headers);
  
  let userId = null;
  
  // Try to get user ID from token if present
  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      userId = decoded.id;
      console.log('User authenticated from token:', userId);
    } catch (err) {
      console.error('Token verification failed:', err.message);
    }
  }
  
  // If no valid token, try to get user_id from request body
  if (!userId) {
    userId = req.body.user_id;
    console.log('Using user_id from request body:', userId);
  }
  
  // If still no user_id, return error
  if (!userId) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please log in.'
    });
  }
  
  const { plan_id, plan_name, plan_price, card_number, expiry, cvv, address } = req.body;
  
  // Log the request to help with debugging
  console.log('Subscription request received:', { 
    plan_id, 
    plan_name, 
    user_id: userId
  });
  
  // Extract last four digits of card number
  const lastFour = card_number.replace(/\s/g, '').slice(-4);
  
  // Insert subscription record
  db.query(
    'INSERT INTO user_subscriptions (user_id, plan_id, payment_method, last_four) VALUES (?, ?, ?, ?)',
    [userId, plan_id, 'Credit Card', lastFour],
    (err, result) => {
      if (err) {
        console.error('Error creating subscription:', err);
        return res.status(500).json({ 
          success: false,
          message: 'Failed to create subscription. Please try again.',
          error: err.message 
        });
      }
      
      console.log(`Subscription created for user ${userId}, plan ${plan_id}`);
      res.status(201).json({ 
        success: true,
        message: 'Subscription created successfully',
        subscription_id: result.insertId
      });
    }
  );
});

// Get user's active subscription
app.get('/api/subscription', authenticateToken, (req, res) => {
  db.query(
    `SELECT us.*, sp.name as plan_name, sp.price as plan_price, sp.features 
     FROM user_subscriptions us 
     JOIN subscription_plans sp ON us.plan_id = sp.id 
     WHERE us.user_id = ? AND us.status = 'active'
     ORDER BY us.start_date DESC LIMIT 1`,
    [req.user.id],
    (err, results) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ message: 'Server error' });
      }
      
      if (results.length === 0) {
        return res.status(404).json({ message: 'No active subscription found' });
      }
      
      res.json({ subscription: results[0] });
    }
  );
});

// Protected route example
app.get('/api/profile', authenticateToken, (req, res) => {
  db.query('SELECT id, fullname, email, created_at FROM users WHERE id = ?', [req.user.id], (err, results) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ message: 'Server error' });
    }
    
    if (results.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json({ user: results[0] });
  });
});

// Contact form submission endpoint
app.post('/api/contact', (req, res) => {
  const { fullname, email, subject, message } = req.body;
  
  // Validate input
  if (!fullname || !email || !subject || !message) {
    return res.status(400).json({ 
      success: false,
      message: 'All fields are required' 
    });
  }
  
  // Validate subject is one of the allowed values
  const allowedSubjects = ['general', 'support', 'billing', 'feedback', 'partnership'];
  if (!allowedSubjects.includes(subject)) {
    return res.status(400).json({ 
      success: false,
      message: 'Invalid subject' 
    });
  }
  
  // Insert contact message
  db.query(
    'INSERT INTO contact_messages (fullname, email, subject, message) VALUES (?, ?, ?, ?)',
    [fullname, email, subject, message],
    (err, result) => {
      if (err) {
        console.error('Error saving contact message:', err);
        return res.status(500).json({ 
          success: false,
          message: 'Failed to send message. Please try again later.',
          error: err.message 
        });
      }
      
      console.log(`Contact message received from ${fullname} (${email})`);
      res.status(201).json({ 
        success: true,
        message: 'Your message has been sent successfully. We will get back to you soon.',
        messageId: result.insertId
      });
    }
  );
});

// Support ticket submission endpoint
app.post('/api/support-ticket', (req, res) => {
  const { fullname, email, issueType, device, description } = req.body;
  
  // Get user ID if authenticated
  let userId = null;
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      userId = decoded.id;
    } catch (err) {
      console.log('User not authenticated');
    }
  }
  
  // Validate input
  if (!fullname || !email || !issueType || !description) {
    return res.status(400).json({ 
      success: false,
      message: 'Required fields missing: name, email, issue type, and description are mandatory' 
    });
  }
  
  // Validate issue type
  const allowedIssueTypes = ['account', 'billing', 'streaming', 'content', 'technical', 'other'];
  if (!allowedIssueTypes.includes(issueType)) {
    return res.status(400).json({ 
      success: false,
      message: 'Invalid issue type' 
    });
  }
  
  // Insert support ticket
  db.query(
    'INSERT INTO support_tickets (fullname, email, issue_type, device, description, user_id) VALUES (?, ?, ?, ?, ?, ?)',
    [fullname, email, issueType, device, description, userId],
    (err, result) => {
      if (err) {
        console.error('Error creating support ticket:', err);
        return res.status(500).json({ 
          success: false,
          message: 'Failed to submit support ticket. Please try again later.',
          error: err.message 
        });
      }
      
      const ticketId = result.insertId;
      console.log(`Support ticket #${ticketId} created from ${fullname} (${email})`);
      
      res.status(201).json({ 
        success: true,
        message: 'Your support ticket has been submitted successfully. Our team will get back to you within 24 hours.',
        ticketId: ticketId,
        ticketNumber: `SF-${new Date().getFullYear()}-${ticketId}`
      });
    }
  );
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

// Get support tickets (admin endpoint)
app.get('/api/support-tickets', authenticateToken, (req, res) => {
  // Get status filter from query params
  const { status } = req.query;
  
  // Base query
  let query = `
    SELECT st.*, 
           u.fullname as user_fullname, 
           u.email as user_email 
    FROM support_tickets st
    LEFT JOIN users u ON st.user_id = u.id
  `;
  
  // Add WHERE clause if status filter is provided
  const queryParams = [];
  if (status && ['new', 'in_progress', 'resolved', 'closed'].includes(status)) {
    query += ` WHERE st.status = ?`;
    queryParams.push(status);
  }
  
  // Add ORDER BY to get newest first
  query += ` ORDER BY st.created_at DESC`;
  
  // Execute query
  db.query(query, queryParams, (err, results) => {
    if (err) {
      console.error('Database error fetching support tickets:', err);
      return res.status(500).json({ 
        success: false,
        message: 'Failed to fetch support tickets.',
        error: err.message 
      });
    }
    
    res.json({
      success: true,
      tickets: results
    });
  });
});

// Get user's own support tickets
app.get('/api/my-support-tickets', authenticateToken, (req, res) => {
  // Get user ID from token
  const userId = req.user.id;
  
  // Get status filter from query params
  const { status } = req.query;
  
  // Base query
  let query = `
    SELECT * FROM support_tickets 
    WHERE (user_id = ? OR email = ?)
  `;
  
  // Add status filter if provided
  const queryParams = [userId, req.user.email];
  if (status && ['new', 'in_progress', 'resolved', 'closed'].includes(status)) {
    query += ` AND status = ?`;
    queryParams.push(status);
  }
  
  // Add ORDER BY to get newest first
  query += ` ORDER BY created_at DESC`;
  
  // Execute query
  db.query(query, queryParams, (err, results) => {
    if (err) {
      console.error('Database error fetching user support tickets:', err);
      return res.status(500).json({ 
        success: false,
        message: 'Failed to fetch your support tickets.',
        error: err.message 
      });
    }
    
    res.json({
      success: true,
      tickets: results
    });
  });
});

// Update support ticket status (admin endpoint)
app.put('/api/support-tickets/:ticketId/status', authenticateToken, (req, res) => {
  const { ticketId } = req.params;
  const { status } = req.body;
  
  // Validate status
  if (!status || !['new', 'in_progress', 'resolved', 'closed'].includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid status. Must be one of: new, in_progress, resolved, closed'
    });
  }
  
  // Update ticket status
  db.query(
    'UPDATE support_tickets SET status = ? WHERE id = ?',
    [status, ticketId],
    (err, result) => {
      if (err) {
        console.error('Database error updating ticket status:', err);
        return res.status(500).json({
          success: false,
          message: 'Failed to update ticket status.',
          error: err.message
        });
      }
      
      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: 'Ticket not found or no changes were made.'
        });
      }
      
      res.json({
        success: true,
        message: `Ticket status updated to ${status}.`,
        ticketId: ticketId
      });
    }
  );
}); 
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

const router = express.Router();
const demoAccounts = [
  {
    id: 'demo-admin',
    name: 'SwiftParcel Admin',
    email: process.env.DEMO_ADMIN_EMAIL,
    passwordHash: process.env.DEMO_ADMIN_PASSWORD_HASH,
    role: 'admin'
  },
  {
    id: 'demo-agent',
    name: 'SwiftParcel Agent',
    email: process.env.DEMO_AGENT_EMAIL,
    passwordHash: process.env.DEMO_AGENT_PASSWORD_HASH,
    role: 'agent'
  }
].filter((account) => account.email && account.passwordHash && !account.passwordHash.startsWith('replace_'));

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !String(name).trim() || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
    }
    const hashedPassword = await bcrypt.hash(password, 12);
    const customer = await Customer.create({ name, email, password: hashedPassword, phone, role: 'customer' });
    return res.status(201).json({
      success: true,
      data: { customer: { id: customer.id, name: customer.name, email: customer.email, phone: customer.phone, role: customer.role } }
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password are required' });
    const normalizedEmail = String(email).toLowerCase().trim();
    const demoAccount = demoAccounts.find((account) => account.email.toLowerCase().trim() === normalizedEmail);
    if (demoAccount) {
      if (!(await bcrypt.compare(String(password), demoAccount.passwordHash))) {
        return res.status(401).json({ success: false, message: 'Invalid email or password' });
      }
      const token = jwt.sign({ id: demoAccount.id, role: demoAccount.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
      return res.json({
        success: true,
        data: {
          token,
          customer: { id: demoAccount.id, name: demoAccount.name, email: demoAccount.email, role: demoAccount.role }
        }
      });
    }

    const customer = await Customer.findOne({ email: normalizedEmail }).select('+password');
    if (!customer || !(await bcrypt.compare(password, customer.password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    const token = jwt.sign({ id: customer.id, role: customer.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
    return res.json({
      success: true,
      data: {
        token,
        customer: { id: customer.id, name: customer.name, email: customer.email, phone: customer.phone, role: customer.role }
      }
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;

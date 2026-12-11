import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'secret', {
    expiresIn: '30d'
  });
};

export const registerUser = async (req, res) => {
  try {
    const { name, email, password, storeName, connectedMarketplaces } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }

    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    const user = await User.create({
      name: name || 'Online Seller',
      email: normalizedEmail,
      password,
      storeName: storeName || 'My Marketplace Store',
      connectedMarketplaces: connectedMarketplaces && connectedMarketplaces.length > 0 
        ? connectedMarketplaces 
        : ['Amazon', 'Flipkart']
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      storeName: user.storeName,
      connectedMarketplaces: user.connectedMarketplaces,
      token: generateToken(user._id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        storeName: user.storeName,
        connectedMarketplaces: user.connectedMarketplaces,
        token: generateToken(user._id)
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getUserProfile = async (req, res) => {
  try {
    const user = req.user || await User.findById(req.query.userId) || await User.findOne();
    if (user) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        storeName: user.storeName,
        connectedMarketplaces: user.connectedMarketplaces
      });
    } else {
      res.status(404).json({ message: 'Seller profile not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.name = req.body.name || user.name;
    user.storeName = req.body.storeName || user.storeName;
    if (req.body.connectedMarketplaces) {
      user.connectedMarketplaces = req.body.connectedMarketplaces;
    }
    if (req.body.password) {
      user.password = req.body.password;
    }

    const updatedUser = await user.save();
    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      storeName: updatedUser.storeName,
      connectedMarketplaces: updatedUser.connectedMarketplaces
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

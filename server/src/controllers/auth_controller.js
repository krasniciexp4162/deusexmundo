// import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../model/User.js';
import Setting from '../model/Setting.js';
import dotenv from "dotenv";
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import axios from "axios";
import { loginMiddleware, recordFailedAttempt, failedAttempts } from "../middleware/loginMiddleware.js";

dotenv.config();
// console.log('env', process.env);
const JWT_SECRET = process.env.SECRET_KEY;

const transporter = nodemailer.createTransport({
    host: 'smtp.domain.com',
    port: 465,
    tls: { rejectUnauthorized: false },
    auth: {
        user: 'support@deusexmundo.com',
        pass: 'Supp0r7S3cretP@$$',
    },
});

function generateLicenseKey() {
  const licenseKey = crypto.randomBytes(32).toString('hex');
  return licenseKey;
}

export const login =  async (req, res) => {
    const { email, password } = req.body;
    const ip = req.connection.remoteAddress;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please enter all fields' });
    }
 
    try {
      // Check for existing user
      const user = await User.findOne({ email });
      if (!user) {
        recordFailedAttempt(ip);
        throw Error('User does not exist');
      }

      let setting = await Setting.find();
      if (!setting) throw Error('There is no setting data');
      
      if (setting.length === 0) {
        const newSetting = new Setting({
          payment: "PayPal"
        });
        setting = await newSetting.save();
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        recordFailedAttempt(ip);
        throw Error('Invalid credentials');
      }

      const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: 1800 });
      if (!token) throw Error('Couldnt sign the token');

      failedAttempts[ip] = undefined;

      res.status(200).json({
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          licenseKey: user.licenseKey,
          role: user.role,
          price: setting[0]?.price,
          payment: setting[0]?.payment,
          paymentStatus: setting[0]?.status
        }
      });

    } catch (e) {
      res.status(400).json({ message: e.message });
    }
};

export const register =  async (req, res) => {
    const { name, email, password, recaptchaValue } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please enter all fields' });
    }

    // let licenseKey = generateLicenseKey();

    try {

      const response = await axios.post(
        `https://www.google.com/recaptcha/api/siteverify?secret=${process.env.RECAPTCHA_SECRET_KEY}&response=${recaptchaValue}`
      );
  
      // console.log('recaptcha-validate', response.data)
      // Check response status and send back to the client-side
      if (response.data.success) {
      
        const user = await User.findOne({ email });
        if (user) throw Error('User already exists');

        const salt = await bcrypt.genSalt(10);
        if (!salt) throw Error('Something went wrong with bcrypt');

        const hash = await bcrypt.hash(password, salt);
        if (!hash) throw Error('Something went wrong hashing the password');

        const mailOptions = {
          from: 'noreply@deusexmundo.com',
          to: email,
          subject: 'Confirmation for sign up',
          text: 'You signed up to deusexmundo.com',
        };

        transporter.sendMail(mailOptions, async (error, info) => {
          if (error) {
            console.log(error);
            res.status(200).json({ error: 'Email could not be sent.'});
          } else {
            console.log('Email sent: ' + info.response);
            
            const newUser = new User({
              name,
              email,
              licenseKey: "",
              password: hash
            });

            const savedUser = await newUser.save();
            if (!savedUser) throw Error('Something went wrong saving the user');

            const token = jwt.sign({ id: savedUser._id }, JWT_SECRET, {
            expiresIn: 3600
            });

            res.status(200).json({
              token,
              user: {
                id: savedUser.id,
                name: savedUser.name,
                email: savedUser.email
              }
            });
          }
        });

      } else {
        res.status(200).json({ error: 'You are not a human.' });
      }

    } catch (e) {
      res.status(200).json({ error: e.message });
    }
};

/**
 * @route   GET api/auth/user
 * @desc    Get user data
 * @access  Private
 */

export const getPassword =  async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) throw Error('User Does not exist');
    res.json(user);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

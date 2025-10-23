import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from 'crypto';
import axios from "axios";

import User from "../model/User.js";
import Setting from "../model/Setting.js";
import Captcha from "../model/Captcha.js";
import Transaction from "../model/Transaction.js";
import UserMessage from "../model/UserMessage.js";
import MassMail from "../model/MassMail.js";
import fs from 'fs';
import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
    host: 'smtp.domain.com',
    port: 465,
    tls: { rejectUnauthorized: false },
    auth: {
        user: 'support@deusexmundo.com',
        pass: 'Supp0r7S3cretP@$$',
    },
});

const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
  // The standard secure default length for RSA keys is 2048 bits
  modulusLength: 2048,
  publicKeyEncoding: {
    type: "pkcs1",
    format: "pem",
  },
  privateKeyEncoding: {
    type: "pkcs1",
    format: "pem",
  },
});

const _rsaEncrypt = (plain) => {
  plain = JSON.stringify(plain);
  const encryptedData = crypto.privateEncrypt(
      privateKey,
      Buffer.from(plain)
  );

  return encryptedData.toString("base64");
}

const _rsaDecrypt = (encrypt) => {
  const decryptedData = crypto.publicDecrypt(
      publicKey,
      Buffer.from(encrypt, "base64")
  );

  return JSON.parse(decryptedData.toString());
}

const generateRandomNumber = (length) => {
  let result           = '';
  let characters       = '0123456789';
  let charactersLength = characters.length;
  for ( let i = 0; i < length; i++ ) {
      result += characters.charAt(Math.floor(Math.random() * charactersLength));
  }
  return result;
}

function generateKey() {
  const validKeyChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let key = '';

  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 7; j++) {
      const randomIndex = Math.floor(Math.random() * 36);
      key += validKeyChars[randomIndex];
    }

    if (i !== 4) {
      key += '-';
    }
  }

  return key;
}

function generateLicenseKey() {
  const keyPath = 'C:/Users/Administrator/Desktop/Server/Keys/';
  const key = generateKey();

  if (fs.existsSync(keyPath + key + '.bin')) {
    return generateLicenseKey(); // Regenerate key if file already exists
  }

  // const KFE = {
  //   IsVirgin: true,
  //   aCreationDate: new Date(),
  //   aActivationDate: 0,
  //   aUsedCount: 0,
  //   aInvalidated: false,
  //   aFirstName: '',
  //   aLastName: '',
  //   aEmail: '',
  //   aSystemID: '',
  //   aMbID: '',
  //   aHdID: ''
  // };

  // const F = fs.createWriteStream(keyPath + key + '.bin');
  // F.write(Buffer.from(Object.values(KFE))); // Write KFE to the file
  // F.end();

  // fs.writeFile(keyPath + key + '.bin', Buffer.from(Object.values(KFE)), (err) => {
  //   if (err) {
  //     console.error(err);
  //     return;
  //   }
    
  //   console.log('Data written to the file successfully!');
  // });

  
  const KFE = Buffer.alloc(808, 0);

  const now = new Date();

  KFE.writeInt8(1, 0); // KFE.IsVirgin
  KFE.writeBigInt64LE(BigInt(now.getTime()), 8); // KFE.aCreationDate
  // KFE.writeBigInt64LE(BigInt(0), 12); // KFE.aActivationDate
  // KFE.writeInt32LE(0, 20); // KFE.aUsedCount
  // KFE.writeInt8(0, 24); // KFE.aInvalidated
  // KFE.write(('\0'.repeat(100)), 25); // KFE.aFirstName
  // KFE.write(('\0'.repeat(100)), 125); // KFE.aLastName
  // KFE.write(('\0'.repeat(100)), 225); // KFE.aEmail
  // KFE.write(('\0'.repeat(100)), 325); // KFE.aSystemID
  // KFE.write(('\0'.repeat(100)), 425); // KFE.aMbID
  // KFE.write(('\0'.repeat(100)), 525); // KFE.aHdID
  
  try {
    fs.accessSync(keyPath + key + '.bin'); // Check if file exists
    console.log('File "aaa.bin" already exists.');
  } catch (err) {
    const filePath = keyPath + key + '.bin'; // Replace KeyPath and Key with actual values
    const fileStream = fs.createWriteStream(filePath);
    fileStream.write(KFE);
    fileStream.end();
    console.log(`Data written to the file "${filePath}" successfully!`);
  }

  return key;
}

function generateStringKey() {
  const licenseKey = crypto.randomBytes(32).toString('hex');
  return licenseKey;
}

export const signup = async (req, res) => {
  const {
    name,
    email,
    password,
    city,
    state,
    country,
    occupation,
    phoneNumber,
    transactions,
    role,
  } = req.body;

  try {
    const oldUser = await User.findOne({ email });

    if (oldUser)
      return res.status(400).json({ message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 12);

    const result = await User.create({
      email,
      password: hashedPassword,
      name,
      city,
      state,
      country,
      occupation,
      phoneNumber,
      transactions,
      role,
    });

    const token = jwt.sign(
      { email: result.email, id: result._id },
      process.env.SECRET_KEY,
      {
        expiresIn: "48h",
      }
    );

    const user = {
      _id: result._id,
      email: result.email,
      password: result.password,
      name: result.name,
      city: result.city,
      state: result.state,
      country: result.country,
      occupation: result.occupation,
      phoneNumber: result.phoneNumber,
      transactions: result.transactions,
      role: result.role,
    };

    res.status(201).json({
      status: 201,
      message: "User register successfully!",
      result: user,
      token: token,
    });
  } catch (error) {
    res.status(500).json({ message: "Something went wrong" });

    console.log(error.message);
  }
};

export const signin = async (req, res) => {
  try {
    const { email, password } = req.body;

    const oldUser = await User.findOne({ email });

    if (!oldUser)
      return res.status(404).json({ message: "User doesn't exist" });

    const isPasswordCorrect = await bcrypt.compare(password, oldUser.password);

    if (!isPasswordCorrect)
      return res.status(400).json({ message: "Invalid credentials" });

    const token = jwt.sign({ id: oldUser._id }, process.env.SECRET_KEY, {
      expiresIn: "148h",
    });

    res
      .status(200)
      .json({ status: 200, message: "User login successfully!", token: token });
  } catch (err) {
    res
      .status(500)
      .json({ status: 500, message: "Internal server error!", error: err });
  }
};

export const fetchUser = async (req, res) => {
  try {
    const id = req.params.id;

    // console.log('iiiddd', id);

    const result = await User.findById(id);

    // console.log('user-result', result);

    res.status(200).json(result);
  } catch (e) {
    res.status(404).json({ message: e.message });
  }
};

export const getSetting = async (req, res) => {
  try {
   
    const result = await Setting.find();

    // console.log('setting-result', result);

    res.status(200).json(result[0]);
  } catch (e) {
    res.status(404).json({ message: e.message });
  }
};

export const updatePrice =  async (req, res) => {
  const { id, price } = req.body;

  if (!price) {
    return res.status(200).json({ message: 'Please enter correct input' });
  }

  try {
    const countSetting = await Setting.countDocuments();
    if (countSetting === 0) {
      const newSetting = new Setting({
        price
      });

      const savedSetting = await newSetting.save();
      if (!savedSetting) throw Error('Something went wrong saving the setting');

      res.status(200).json({
        success: true
      });

    } else {
      const setting = await Setting.findById(id);
      if (!setting) throw Error('Setting does not exists');

      setting.price = price;

      const savedSetting = await setting.save();
      if (!savedSetting) throw Error('Something went wrong saving the setting');

      res.status(200).json({
        success: true
      });
    }    

  } catch (e) {
    res.status(200).json({ 
      success: false,
      error: e.message 
    });
  }
};

export const updatePaymentStatus =  async (req, res) => {
  const { id, paymentStatus } = req.body;

  if (!paymentStatus) {
    return res.status(200).json({ message: 'Please enter correct input' });
  }

  try {
    const countSetting = await Setting.countDocuments();
    if (countSetting === 0) {
      const newSetting = new Setting({
        status: paymentStatus
      });

      const savedSetting = await newSetting.save();
      if (!savedSetting) throw Error('Something went wrong saving the setting');

      res.status(200).json({
        success: true
      });

    } else {
      const setting = await Setting.findById(id);
      if (!setting) throw Error('Setting does not exists');

      setting.status = paymentStatus;

      const savedSetting = await setting.save();
      if (!savedSetting) throw Error('Something went wrong saving the setting');

      res.status(200).json({
        success: true
      });
    }

  } catch (e) {
    res.status(200).json({ 
      success: false,
      error: e.message 
    });
  }
};

export const getDashboardStats = async (req, res) => {
  try {
    
    // console.log('req.params', req.query.id);
    const {id, startDate, endDate} = req.query;
    const user = JSON.parse(id);
    const _startDate = new Date(startDate);
    let _endDate = new Date(endDate);

    _endDate.setDate(_endDate.getDate() + 1);
    // console.log('dateee', _startDate, _endDate);

    let criteria = {}
    if (user.role === 'admin') {
      criteria = {         
        createdAt: {
          $gte: _startDate,
          $lte: _endDate
        },
        // mode: mode     
      };
    } else {
      criteria = {
        createdAt: {
          $gte: _startDate,
          $lte: _endDate
        },
        user: user.name,
        // mode: mode 
      };
    }

    /* Recent Transactions */
    const transactions = await Transaction.aggregate([
      {
        $match: criteria
      }, 
      {
        $addFields: {
          amountDouble: { $toDouble: "$amount" }
        }
      },     
      {
        $group: {
          _id: null,
          usdAmount: { $sum: 
            { $cond: [
              { $and: [ { $eq: ["$status", "approved"] }, { $eq: ["$currency", "USD"] } ] }, "$amountDouble", 0] 
            } 
          },
        }
      }
    ]);

    const totalUser = await User.countDocuments({ role: 'player' });
    const purchasCount = await User.countDocuments({ role: 'player', licenseKey: {$ne: ""} });

    let result = {
      userCount: 0,
      purchaseCount: 0,
      usdAmount: 0,
    };
    if (transactions.length > 0) {
      // console.log('dddd', transactions);
      result.usdAmount = transactions[0].usdAmount;
    }
    if (totalUser > 0) {
      // console.log('dddd', transactions);
      result.userCount = totalUser;
    }
    if (purchasCount > 0) {
      // console.log('dddd', transactions);
      result.purchaseCount = purchasCount;
    }

    res.status(200).json(result);
  } catch (error) {
    res.status(404).json({ message: error.message });
  }
};

export const getChartStats = async (req, res) => {
  try {
    
    // console.log('req.params', req.query.id);
    const {id, startDate, endDate} = req.query;
    const user = JSON.parse(id);
    const _startDate = new Date(startDate);
    let _endDate = new Date(endDate);

    // _endDate.setDate(_endDate.getDate() + 1);
    // console.log('dateee', _startDate, _endDate, mode);

    let criteria = {}
    if (user.role === 'admin') {
      criteria = {         
        createdAt: {
          $gte: _startDate,
          $lte: _endDate
        },
        mode      
      };
    } else {
      criteria = {
        createdAt: {
          $gte: _startDate,
          $lte: _endDate
        },
        user: user.name,
        mode 
      };
    }
    // console.log('cccccriteriaaaa', criteria);
    /* Recent Transactions */
    let transactions = await Transaction.aggregate([
      {
        $match: criteria
      }, 
      {
        $group: {
            _id: {
                year: { $year: "$createdAt" },
                month: { $month: "$createdAt" },
                day: { $dayOfMonth: "$createdAt" }
            },
            totalCount: { $sum: 1 },
            approvedCount: {
                $sum: {
                    $cond: [{ $eq: ["$status", "approved"] }, 1, 0]
                }
            }
        }
      },
      {
        $project: {
            date: {
                $dateToString: {
                    format: "%Y-%m-%d",
                    date: {
                        $dateFromParts: {
                            'year': "$_id.year",
                            'month': "$_id.month",
                            'day': "$_id.day"
                        }
                    }
                }
            },
            totalCount: 1,
            approvedCount: 1
        }
    },
    {
        $sort: {
            "date": 1
        }
    }
    ]);

    let generateDateList = (start, end) => {
      let dateArray = [];
      let currentDate = start;
  
      while (currentDate <= end) {
          dateArray.push(new Date(currentDate));
          currentDate.setDate(currentDate.getDate() + 1);
      }
  
      return dateArray;
    }
    
    let allDates = generateDateList(_startDate, _endDate);
    
    let result = [];
    
    if (transactions.length > 0) {
      // Merge the results with allDates
      allDates.forEach(date => {
        let dateString = date.toISOString().slice(0, 10);
        let matchedData = transactions.find(d => d.date === dateString);
      
        if (matchedData) {
          // console.log(`Date: ${date.toISOString().slice(0, 10)}, Total Count: ${matchedData.totalCount}, Approved Count: ${matchedData.approvedCount}`);
          result.push({date: dateString, totalCount: matchedData.totalCount, approvedCount: matchedData.approvedCount});
        } else {
          // console.log(`Date: ${date.toISOString().slice(0, 10)}, Total Count: 0, Approved Count: 0`);
          result.push({date: dateString, totalCount: 0, approvedCount: 0});
        }
      });
    }

    // console.log('result-chart', result);

    res.status(200).json(result);
  } catch (error) {
    res.status(404).json({ message: error.message });
  }
};

export const getPieStats = async (req, res) => {
  try {
    
    // console.log('req.params', req.query.id);
    const {id, startDate, endDate} = req.query;
    const user = JSON.parse(id);
    const _startDate = new Date(startDate);
    let _endDate = new Date(endDate);

    _endDate.setDate(_endDate.getDate() + 1);
    // console.log('dateee', _startDate, _endDate);

    let criteria = {}
    if (user.role === 'admin') {
      criteria = {         
        createdAt: {
          $gte: _startDate,
          $lte: _endDate
        },
        // mode     
      };
    } else {
      criteria = {
        createdAt: {
          $gte: _startDate,
          $lte: _endDate
        },
        user: user.name,
        // mode 
      };
    }

    /* Recent Transactions */
    const transactions = await Transaction.aggregate([
      {
        $match: criteria
      }, 
      {
        $addFields: {
          amountDouble: { $toDouble: "$amount" }
        }
      },     
      {
        $group: {
          _id: null,
          totalAmount: { $sum: "$amountDouble" },
          approvedAmount: { $sum: { $cond: [{ $eq: ["$status", "approved"] }, "$amountDouble", 0] } },
          declinedAmount: { $sum: { $cond: [{ $eq: ["$status", "declined"] }, "$amountDouble", 0] } },
          cancelledAmount: { $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, "$amountDouble", 0] } },
          pendingAmount: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, "$amountDouble", 0] } },
          errorAmount: { $sum: { $cond: [{ $eq: ["$status", "error"] }, "$amountDouble", 0] } },
        }
      }
    ]);

    let result = {
      totalAmount: 0,
      approvedAmount: 0,
      declinedAmount: 0,
      cancelledAmount: 0,
      pendingAmount: 0,
      errorAmount: 0,
    };
    if (transactions.length > 0) {
      // console.log('dddd', transactions);
      result.totalAmount = transactions[0].totalAmount;
      result.approvedAmount = transactions[0].approvedAmount;
      result.declinedAmount = transactions[0].declinedAmount;
      result.cancelledAmount = transactions[0].cancelledAmount;
      result.pendingAmount = transactions[0].pendingAmount;
      result.errorAmount = transactions[0].errorAmount;
    }

    res.status(200).json(result);
  } catch (error) {
    res.status(404).json({ message: error.message });
  }
};

export const addUser =  async (req, res) => {
  const { name, email, password, type="2D (BL)", currency="USD" } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Please enter all fields' });
  }

  let licenseKey = generateLicenseKey();

  try {
    const user = await User.findOne({ email });
    if (user) throw Error('User already exists');

    const salt = await bcrypt.genSalt(10);
    if (!salt) throw Error('Something went wrong with bcrypt');

    const hash = await bcrypt.hash(password, salt);
    if (!hash) throw Error('Something went wrong hashing the password');

    const newUser = new User({
      name,
      email,
      type,
      currency,
      licenseKey,
      password: hash
    });

    const savedUser = await newUser.save();
    if (!savedUser) throw Error('Something went wrong saving the user');

    res.status(200).json({
      success: true
    });

  } catch (e) {
    res.status(400).json({ 
      success: false,
      error: e.message 
    });
  }
};

export const updateUser =  async (req, res) => {
  const { id, licenseKey="", status="activated" } = req.body;

  if (!status || !licenseKey) {
    return res.status(400).json({ message: 'Please enter all fields' });
  }

  try {
    const user = await User.findById(id);
    if (!user) throw Error('User does not exists');

    user.licenseKey = licenseKey;
    user.status = status;

    const savedUser = await user.save();
    if (!savedUser) throw Error('Something went wrong saving the user');

    res.status(200).json({
      success: true
    });

  } catch (e) {
    res.status(400).json({ 
      success: false,
      error: e.message 
    });
  }
};

export const updatePurchase =  async (req, res) => {
  const { id, status } = req.body;

  try {
    const user = await User.findById(id);
    if (!user) throw Error('User does not exists');
    
    user.purchaseStatus = status?'purchased':'failed';
    user.purchaseTime = new Date();

	  let licenseKey = "";
    if (status) {
      licenseKey = generateLicenseKey();
      user.licenseKey = licenseKey;
    }
    const savedUser = await user.save();
    if (!savedUser) throw Error('Something went wrong saving the user');

    const mailOptions = {
      from: 'noreply@deusexmundo.com',
      to: user.email,
      subject: 'Thank you for purchasing',
      text: 'Greetings ' + user.name + ', thank you for your business.\nPlease note that the key is only valid on one computer, if you try to use it on several computers the key will be invalidated and you can no longer use it.\nIf you have issues please contact support@deusexmundo.com.\nYou can download the game as often as you need for free.\nIf you lose your key just log into the website, you can find a copy of it in the Home page.\nCopy the entire key with the hyphens included ' + licenseKey,
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
          console.log(error);
          res.status(200).json({ error: 'Email could not be sent.'});
      } else {
          console.log('Email sent: ' + info.response);		  
        
        res.status(200).json({
          success: true
        });
      }
    });

  } catch (e) {
    res.status(400).json({ 
      success: false,
      error: e.message 
    });
  }
};

export const updatePassword =  async (req, res) => {
  const { id, oldP, newP } = req.body;

  if (!oldP || !newP) {
    return res.status(200).json({ success: false, error: 'Please enter all fields.' });
  }

  try {
    const user = await User.findById(id);
    if (!user) throw Error('User does not exists');

    const isMatch = await bcrypt.compare(oldP, user.password);
    if (!isMatch) throw Error('Wrong old password');

    const salt = await bcrypt.genSalt(10);
    if (!salt) throw Error('Something went wrong with bcrypt');

    const hash = await bcrypt.hash(newP, salt);
    if (!hash) throw Error('Something went wrong hashing the password');

    user.password = hash;

    const savedUser = await user.save();
    if (!savedUser) throw Error('Something went wrong saving the user');

    res.status(200).json({
      success: true
    });

  } catch (e) {
    res.status(200).json({ 
      success: false,
      error: e.message 
    });
  }
};

export const deleteUser =  async (req, res) => {
  const { id } = req.body;

  try {
    const user = await User.findByIdAndDelete(id);
    if (!user) throw Error('Something went wrong deleting the user');

    res.status(200).json({
      success: true
    });

  } catch (e) {
    res.status(400).json({ 
      success: false,
      error: e.message 
    });
  }
};

export const deleteTransaction =  async (req, res) => {
  const { id } = req.body;

  try {
    const user = await Transaction.findByIdAndDelete(id);
    if (!user) throw Error('Something went wrong deleting the transaction');

    res.status(200).json({
      success: true
    });

  } catch (e) {
    res.status(400).json({ 
      success: false,
      error: e.message 
    });
  }
};

export const addUserMessage =  async (req, res) => {
  const { name, email, phone, message, recaptchaValue } = req.body;

  if (!name || !email || !phone) {
    return res.status(200).json({ message: 'Please enter all fields' });
  }

  try {

    const response = await axios.post(
      `https://www.google.com/recaptcha/api/siteverify?secret=${process.env.RECAPTCHA_SECRET_KEY}&response=${recaptchaValue}`
    );

    // console.log('recaptcha-validate', response.data)
    // Check response status and send back to the client-side
    if (response.data.success) {
      
      const mailOptions = {
        from: 'noreply@deusexmundo.com',
        to: 'support@deusexmundo.com',
        subject: 'DeusExMundo - User message',
        text: 'Name: ' + name + '\nEmail: ' + email + '\nPhone: ' + phone + '\nMessage: ' + message,
      };

      transporter.sendMail(mailOptions, async (error, info) => {
        if (error) {
          console.log(error);
          res.status(200).json({ error: 'Email could not be sent.'});
        } else {
          console.log('Email sent: ' + info.response);

          const newUserMessage = new UserMessage({
            name,
            email,
            phone,
            message
          });
    
          const savedUserMessage = await newUserMessage.save();
          if (!savedUserMessage) throw Error('Something went wrong saving the user message');
      
          res.status(200).json({
            success: true
          });
        }
      });
    } else {
      res.status(200).json({ 
        success: false,
        error: 'You are not a human.' 
      });
    }

  } catch (e) {
    res.status(200).json({ 
      success: false,
      error: e.message 
    });
  }
};

export const sendMassMails = async (req, res) => {
  const { subject, text } = req.body;

  if (!subject) {
    return res.status(200).json({ success: false, error: 'Please enter the correct email content.' });
  }

  try {
    const users = await User.find({status: 'activated', role: 'player'});
    if (users.length === 0) throw Error('There are no users.');

    let tos = [];
    users.forEach(user => {
      tos.push(user.email)
    });

    // console.log('email list', users, tos);

    const mailOptions = {
      from: 'noreply@deusexmundo.com',
      to: tos,
      subject: subject,
      text: text,
	  html: text
    };

    transporter.sendMail(mailOptions, async (error, info) => {
      if (error) {
        console.log(error);

        res.status(200).json({ success: false, error: 'Email could not be sent.'});
      } else {
        console.log('Email sent: ' + info.response);		  

        const newMassMail = new MassMail({
          subject,
          text
        });
  
        const savedMassMail = await newMassMail.save();
        if (!savedMassMail) throw Error('Something went wrong saving the mass mail');
    
        res.status(200).json({
          success: true,
        });
      }
    });

  } catch (e) {
    res.status(200).json({ 
      success: false,
      error: e.message 
    });
  }
}

export const getMassMails = async (req, res) => {
  try {
   
    const result = await MassMail.find().sort({createdAt: -1});

    res.status(200).json(result);
  } catch (e) {
    res.status(404).json({ message: e.message });
  }
};

export const deleteMassMail =  async (req, res) => {
  const { id } = req.body;

  try {
    const mail = await MassMail.findByIdAndDelete(id);
    if (!mail) throw Error('Something went wrong deleting the mass mail');

    res.status(200).json({
      success: true
    });

  } catch (e) {
    res.status(400).json({ 
      success: false,
      error: e.message 
    });
  }
};

export const sendEmailVerifyCode = async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(200).json({ success: false, error: 'Please enter your email.' });
  }

  try {
    const user = await User.findOne({email});
    if (!user) throw Error('User does not exist');

    const verify_code = generateRandomNumber(6);
    console.log('code-----', user.email, verify_code);

    // return res.status(200).json({
    //   success: true,
    //   encryptCode: _rsaEncrypt({verify_code})
    // });

    const mailOptions = {
      from: 'noreply@deusexmundo.com',
      to: user.email,
      subject: 'Deusexmundo reset password verification',
      text: 'Greetings, here is your security code ' + verify_code + ' to reset your password on Deux Ex Mundo. \nIf it was not you please ignore this message and go to https://deusexmundo.com and change your password, someone has tried to hack your account, make sure to use a strong password that includes lower case and upper case characters, numbers and special chars like $#?!/ etc. \nAnd make sure it is at least 8 characters long.',
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
          console.log(error);
          res.status(200).json({ success: false, error: 'Email could not be sent.'});
      } else {
          console.log('Email sent: ' + info.response);		  
        
        res.status(200).json({
          success: true,
          encryptCode: _rsaEncrypt({verify_code})
        });
      }
    });

  } catch (e) {
    res.status(200).json({ 
      success: false,
      error: e.message 
    });
  }
}

export const checkVerifyCode = async (req, res) => {
  const { verifyCode, encryptCode } = req.body;
  const decData = _rsaDecrypt(encryptCode);
  console.log('verifycode', verifyCode, decData);

  try {
    return  res.status(200).json({
      success: verifyCode === decData.verify_code,
      error: (verifyCode === decData.verify_code)?'':'Invalid vericication code'
    });

  } catch (e) {
    return res.status(200).json({ 
      success: false,
      error: e.message 
    });
  }
}

export const resetPassword = async (req, res) => {
  const { email, password } = req.body;

  if (!password) {
    return res.status(200).json({ success: false, error: 'Please enter all fields.' });
  }

  try {
    const user = await User.findOne({email});
    if (!user) throw Error('User does not exist');

    const salt = await bcrypt.genSalt(10);
    if (!salt) throw Error('Something went wrong with bcrypt');

    const hash = await bcrypt.hash(password, salt);
    if (!hash) throw Error('Something went wrong hashing the password');

    user.password = hash;

    const savedUser = await user.save();
    if (!savedUser) throw Error('Something went wrong saving the user');

    res.status(200).json({
      success: true
    });

  } catch (e) {
    res.status(200).json({ 
      success: false,
      error: e.message 
    });
  }
}
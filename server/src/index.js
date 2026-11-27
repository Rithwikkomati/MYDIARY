import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const app = express();
app.use(express.json({ limit: '1mb' }));
const allowed = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map(s => s.trim());
app.use(cors({ origin: allowed, credentials: true }));

const userSchema = new mongoose.Schema({ email: {type:String, unique:true, required:true, lowercase:true}, passwordHash: {type:String, required:true} }, {timestamps:true});
const entrySchema = new mongoose.Schema({ userId: {type:mongoose.Schema.Types.ObjectId, ref:'User', required:true}, title: {type:String, default:''}, content: {type:String, required:true}, mood: {type:String, default:'😊'}, tags: [String] }, {timestamps:true});
const User = mongoose.model('User', userSchema);
const Entry = mongoose.model('Entry', entrySchema);
const auth = (req,res,next) => {
  try { const token=(req.headers.authorization||'').replace(/^Bearer\s+/i,''); if(!token) return res.status(401).json({message:'Authentication required'}); req.user=jwt.verify(token,process.env.JWT_SECRET); next(); }
  catch { return res.status(401).json({message:'Invalid or expired token'}); }
};
app.get('/api/health', (_req,res)=>res.json({status:'ok', service:'MYDIARY API'}));
app.post('/api/auth/register', async (req,res) => {
  try {
    const email=String(req.body.email||'').trim().toLowerCase(), password=String(req.body.password||'');
    if(!/^\S+@\S+\.\S+$/.test(email) || password.length<8) return res.status(400).json({message:'Enter a valid email and password of at least 8 characters'});
    if(await User.findOne({email})) return res.status(409).json({message:'Email already registered'});
    const user=await User.create({email,passwordHash:await bcrypt.hash(password,12)});
    const token=jwt.sign({id:user.id,email:user.email},process.env.JWT_SECRET,{expiresIn:'7d'});
    res.status(201).json({token,user:{id:user.id,email:user.email}});
  } catch { res.status(500).json({message:'Could not register account'}); }
});
app.post('/api/auth/login', async (req,res) => {
  try {
    const email=String(req.body.email||'').trim().toLowerCase(), password=String(req.body.password||'');
    const user=await User.findOne({email});
    if(!user || !(await bcrypt.compare(password,user.passwordHash))) return res.status(401).json({message:'Invalid email or password'});
    const token=jwt.sign({id:user.id,email:user.email},process.env.JWT_SECRET,{expiresIn:'7d'});
    res.json({token,user:{id:user.id,email:user.email}});
  } catch { res.status(500).json({message:'Could not log in'}); }
});
app.get('/api/entries', auth, async (req,res) => { try { res.json(await Entry.find({userId:req.user.id}).sort({createdAt:-1})); } catch { res.status(500).json({message:'Could not load entries'}); } });
app.post('/api/entries', auth, async (req,res) => {
  try { const content=String(req.body.content||'').trim(); if(!content) return res.status(400).json({message:'Entry content is required'}); const entry=await Entry.create({userId:req.user.id,title:String(req.body.title||''),content,mood:String(req.body.mood||'😊'),tags:Array.isArray(req.body.tags)?req.body.tags.map(String):[]}); res.status(201).json(entry); }
  catch { res.status(500).json({message:'Could not save entry'}); }
});
app.delete('/api/entries/:id', auth, async (req,res) => { try { const result=await Entry.deleteOne({_id:req.params.id,userId:req.user.id}); if(!result.deletedCount) return res.status(404).json({message:'Entry not found'}); res.json({message:'Entry deleted'}); } catch { res.status(400).json({message:'Invalid entry ID'}); } });

const port=process.env.PORT||5000;
if(!process.env.MONGODB_URI || !process.env.JWT_SECRET) { console.error('Missing MONGODB_URI or JWT_SECRET'); process.exit(1); }
mongoose.connect(process.env.MONGODB_URI).then(()=>app.listen(port,'0.0.0.0',()=>console.log(`MYDIARY API listening on ${port}`))).catch(err=>{console.error('MongoDB connection failed:',err.message);process.exit(1);});

import type { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import Joi from 'joi';

// register a new user
export async function register(req: Request, res: Response){
    try {
      const schema = Joi.object ({
        name: Joi.string().required(),
        email: Joi.string().required().email(),
        password: Joi.string().required(),
      });

      const { error, value } = schema.validate(req.body);
        if (error) {
            return res.status(400).json({ message: error?.details[0]?.message });
        }      
    const { name, email, password } = value;

    const existing = await User.findOne({email});

    if(existing){
        return res.status(409).json({message: 'user already exists'})
    }

     const passwordHash = await bcrypt.hash(password, 10);
      
     const user = await User.create({name, email, passwordHash}); 
      
const token = jwt.sign(
  { userId: String(user._id) },
  process.env['JWT_SECRET'] as string,
  { expiresIn: '7d' }
);
return res.status(201).json({ token, user: { id: String(user._id), name, email } });
} catch (error) {
return res.status(500).json({message: "registreation failed"})
}
}
// login user
export async function login(req: Request, res: Response){
    try {
      const loginschema = Joi.object ({
        email: Joi.string().required(),
        password: Joi.string().required(),
      })
      const { error, value } = loginschema.validate(req.body);
        if (error) {
            return res.status(400).json({ message: error?.details[0]?.message });
        }        
    const {email, password} = value;
    const user = await User.findOne({email});
    if(!user){
        return res.status(401).json({message: 'invalid credentials'})
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if(!ok){
        return res.status(401).json({message: 'invalid credentials'})
    };
    const token = jwt.sign(
        { userId: String(user._id), name: user.name, email: user.email },
        process.env['JWT_SECRET'] as string,
        { expiresIn: '7d' }
    );
    return res.status(200).json({token, user: { id: String(user._id), name: user.name, email: user.email } });
    }catch(error){
      return res.status(500).json({message: "login failed"});
    }
}

export default { register, login};
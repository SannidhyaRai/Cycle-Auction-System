import fs from 'fs';
import path from 'path';

const file = path.resolve('src/index.ts');
let code = fs.readFileSync(file, 'utf8');

// Import Request, Response from express
code = code.replace(/import express from "express";/, 'import express, { Request, Response } from "express";');

// Fix multer callbacks
code = code.replace(/destination: \(req, file, cb\) => \{/g, 'destination: (req: any, file: any, cb: any) => {');
code = code.replace(/filename: \(req, file, cb\) => \{/g, 'filename: (req: any, file: any, cb: any) => {');
code = code.replace(/fileFilter: \(req, file, cb\) => \{/g, 'fileFilter: (req: any, file: any, cb: any) => {');

// Fix AuthRequest having no .file or .files
code = code.replace(/if \(!req\.file\)/g, 'if (!(req as any).file)');
code = code.replace(/req\.file\.filename/g, '(req as any).file.filename');
code = code.replace(/req\.files \?/g, '(req as any).files ?');
code = code.replace(/\(req\.files as Express\.Multer\.File\[\]\)/g, '((req as any).files as any[])');

fs.writeFileSync(file, code);
console.log('Fixed types in src/index.ts');

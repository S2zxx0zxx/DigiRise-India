import type {NextConfig} from 'next';
import {resolve} from 'node:path';
const config:NextConfig={output:'export',images:{unoptimized:true},poweredByHeader:false,turbopack:{root:resolve(process.cwd(),'../..')}};
export default config;

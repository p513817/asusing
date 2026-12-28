import {readFileSync} from 'node:fs'

import {metadata,tag} from './version.mjs'

export function productionPage(){
  const shell=readFileSync('src/shell.html','utf8')
  const art=shell.match(/<template id="art">(<svg[\s\S]*?<\/svg>)<\/template>/)?.[1]
  if(!art)throw Error('Missing brand illustration')
  const html=readFileSync('src/ready.html','utf8').replace('<!-- ART -->',()=>art)
    .replace('<title>',metadata+'<title>').replace('<!-- VERSION -->',tag)
  if(/<script\b|<form\b|<input\b|DemoStaff|Demo\d+|示範|asusing_public_demo|\bon\w+=/i.test(html)){
    throw Error('Unexpected interactive or demo content on the production page')
  }
  return html
}

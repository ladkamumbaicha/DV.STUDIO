import {mkdir,rename,rm,writeFile} from 'node:fs/promises'
await rm('private-auction',{force:true,recursive:true})
await rename('client/dist','private-auction')
await mkdir('client/dist',{recursive:true})
await writeFile('client/dist/connection.txt','MBDPL server gate v2')

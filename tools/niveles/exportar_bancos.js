const fs=require('fs'), vm=require('vm');
const src=fs.readFileSync(process.argv[2],'utf8');
const ctx={console}; vm.createContext(ctx);
vm.runInContext(src+'\n;this.__B={GRAMMAR_BANK,VOCAB_BANK,LISTENING_BANK,READING_BANK,SPEAKING_BANK,WRITING_BANK};',ctx);
fs.writeFileSync('/home/claude/scratch/banks.json', JSON.stringify(ctx.__B));
const B=ctx.__B; for(const [k,v] of Object.entries(B)){ console.log(k, Object.keys(v).map(l=>l+':'+(Array.isArray(v[l])?v[l].length+'v/'+v[l].flat(2).length:'?')).join(' ')); }

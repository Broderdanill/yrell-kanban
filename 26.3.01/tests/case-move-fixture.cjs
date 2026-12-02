const path=require('node:path'),{execFileSync}=require('node:child_process'),assert=require('node:assert/strict');
module.exports=root=>{
 const fixtures=JSON.parse(execFileSync('python3',[path.join(root,'tests/case-move-fixture.py'),root],{encoding:'utf8'}));
 const query=c=>{
  const name=c.dataset.recordDefinition.split(':').at(-1);assert(fixtures[name],name);
  // Fixture-only parser: split boolean clauses outside quoted literals and nested parentheses.
  const split=(text,op)=>{let level=0,quote=false,start=0;const out=[];for(let i=0;i<text.length;i++){if(text[i]==='"')quote=!quote;if(quote)continue;if(text[i]==='(')level++;else if(text[i]===')')level--;if(level===0&&text.slice(i,i+op.length).toUpperCase()===op){out.push(text.slice(start,i));start=i+op.length;i=start-1;}}out.push(text.slice(start));return out;};
  const matches=(row,raw)=>{const term=raw.trim();if(!term)return true;let parts=split(term,' OR ');if(parts.length>1)return parts.some(x=>matches(row,x));parts=split(term,' AND ');if(parts.length>1)return parts.every(x=>matches(row,x));if(term.startsWith('(')&&term.endsWith(')'))return matches(row,term.slice(1,-1));
   const m=term.match(/^'([0-9]+)'\s*(>=|<=|!=|=|<|>|LIKE)\s*(?:"([^"]*)"|([0-9]+))$/);assert(m,'Unsupported fixture qualification: '+term);
   const value=row[m[1]],target=m[3]??Number(m[4]),x=m[4]===undefined?value:Number(value);
   switch(m[2]){case '=':return x===target;case '!=':return x!==target;case '>=':return x>=target;case '<=':return x<=target;case '<':return x<target;case '>':return x>target;case 'LIKE':assert(String(target).endsWith('%'));return String(value).startsWith(target.slice(0,-1));default:throw Error(term);}
  };return fixtures[name].filter(row=>matches(row,c.dataset.qualification||''));
 };return {fixtures,query};
};

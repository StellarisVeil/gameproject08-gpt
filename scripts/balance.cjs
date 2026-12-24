const fs=require('fs'),vm=require('vm')
const logic=fs.readFileSync('world.js','utf8')+'\n'+fs.readFileSync('game.js','utf8').split("$('#dust')")[0]
vm.runInNewContext(logic+`
for(const route of [[0,1,2,3],[2,3],[3,2,3,2],[0,1,2,3,0,1]]){
 let results=[]
 for(let i=0;i<5000;i++){
 let b=[]
 route.forEach((k,j)=>auto(b,roll(j<(route.length===6?4:route.length/2)?0:2,k)))
 results.push(total(b,power))
 }
 const mean=results.reduce((x,y)=>x+y)/results.length
 console.log(route,mean,need.map(n=>(n/mean).toFixed(1)))
}
`,{console,document:{addEventListener(){}}})


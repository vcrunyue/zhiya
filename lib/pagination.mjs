export const sizes=[5,10,20,30,50,100]
export function defaultSize(width,height,touch){
 const short=Math.min(width,height)
 if(short<600)return 10
 if(touch||Math.max(width,height)<1100)return 20
 return 30
}
export function validNumber(value,max){
 return /^\d+$/.test(String(value))&&Number(value)>=1&&Number(value)<=max
}
export function resizePage(page,oldSize,size){
 return Math.floor((page-1)*oldSize/size)+1
}
export function pageWindow(page,total){
 const start=Math.max(1,Math.min(page-2,total-4))
 return Array.from({length:Math.min(5,total)},(_,i)=>start+i)
}
export const preferenceKey=(account,list)=>'zhiya:pageSize:'+JSON.stringify([account,list])

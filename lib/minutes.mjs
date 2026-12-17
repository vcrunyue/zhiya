export function remainingMinutes(wallet){
 return wallet.requests.reduce((sum,r)=>sum+(r.status==='approved'?r.minutes:r.status==='used'?-r.minutes:0),0)
}

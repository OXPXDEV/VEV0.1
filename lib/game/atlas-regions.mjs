export function relicRegion(kind,index){
 const essenceCells=[0,1,2,3,4,5,6,7,10,11,12,13,14,15,16,17,20,21,22,23,28,29,30,31];
 const cell=kind==='essence'?essenceCells[index]:index,cols=kind==='essence'?8:6,row=kind==='unique'?6+Math.floor(index/6):kind==='essence'?2+Math.floor(cell/8):Math.floor(index/6);
 const boundaries=[0,180,365,544,714,884,1049,1233,1448];
 return {x:cell%cols*1086/cols,y:boundaries[row],width:1086/cols,height:boundaries[row+1]-boundaries[row]};
}

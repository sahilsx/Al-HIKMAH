export const scholarKey = name => name.trim().replace(/\s+/g,' ').toLowerCase();
export const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export const paymentMethods=['Cash','UPI','Bank transfer','Card','Cheque','Other'];

// Work in integer paise for installments and balances, including in the API.
export function toPaise(value){
  const match=/^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value));
  if(!match)return NaN;
  const amount=Number(match[1]+(match[2]||'').padEnd(2,'0'));
  return Number.isSafeInteger(amount)?amount:NaN;
}
export function feeBalance(fee){
  const total=toPaise(fee.amount);
  // Earlier fees only have a status. Never fabricate their payment details.
  const paid=fee.payments?.length
    ?fee.payments.reduce((sum,p)=>p.voidReason?sum:sum+toPaise(p.amount),0)
    :fee.status==='Paid'?total:0;
  return {total,paid,due:total-paid};
}
export const sections = {
  scholars:{name:'Scholars',one:'scholar',fields:[['name','Scholar name'],['subject','Specialisation','optional']]},
  classes:{name:'Classes',one:'class',fields:[['title','Class name'],['teacher','Scholar'],['day','Day',days],['time','Start time','time'],['room','Room'],['description','Description','optional']]},
  students:{name:'Students',one:'student',fields:[
    ['name','Student name'],['classId','Class','class'],['guardian','Guardian or contact','optional'],
    ['guardianPhone','Guardian phone','optional'],['enrolledOn','Enrollment date','optional']
  ]},
  books:{name:'Library',one:'book',fields:[['title','Book title'],['author','Author'],['subject','Subject'],['status','Availability',['Available','On loan']],['borrower','Borrower name','optional']]},
  notices:{name:'Noticeboard',one:'notice',fields:[['title','Title'],['type','Category',['notice','event','lecture']],['date','Display date'],['desc','Message','textarea']]},
  tasks:{name:'Tasks',one:'task',fields:[['title','Task'],['date','Due date','date'],['status','Status',['Open','Complete']]]},
  fees:{name:'Fees',one:'fee',fields:[['studentId','Student','student'],['title','Fee description'],['amount','Amount (INR)','amount'],['date','Due date','date'],['status','Status',['Due','Paid']]]}
};

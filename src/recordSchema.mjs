export const scholarKey = name => name.trim().replace(/\s+/g,' ').toLowerCase();
export const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export const sections = {
  scholars:{name:'Scholars',one:'scholar',fields:[['name','Scholar name'],['subject','Specialisation','optional']]},
  classes:{name:'Classes',one:'class',fields:[['title','Class name'],['teacher','Scholar'],['day','Day',days],['time','Start time','time'],['room','Room'],['description','Description','optional']]},
  students:{name:'Students',one:'student',fields:[['name','Student name'],['classId','Class','class'],['guardian','Guardian or contact','optional']]},
  books:{name:'Library',one:'book',fields:[['title','Book title'],['author','Author'],['subject','Subject'],['status','Availability',['Available','On loan']],['borrower','Borrower name','optional']]},
  notices:{name:'Noticeboard',one:'notice',fields:[['title','Title'],['type','Category',['notice','event','lecture']],['date','Display date'],['desc','Message','textarea']]},
  tasks:{name:'Tasks',one:'task',fields:[['title','Task'],['date','Due date','date'],['status','Status',['Open','Complete']]]},
  fees:{name:'Fees',one:'fee',fields:[['studentId','Student','student'],['title','Fee description'],['amount','Amount (INR)','amount'],['date','Due date','date'],['status','Status',['Due','Paid']]]}
};

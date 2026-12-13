import {scholarKey} from './recordSchema.mjs';
export {scholarKey};
export {days, sections} from './recordSchema.mjs';
export const localDate = () => {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
export function labelFor(db,key,value) {
  if(key==='studentId') return db.students.find(x=>String(x.id)===value)?.name || 'Unknown student';
  if(key==='classId') return db.classes.find(x=>String(x.id)===value)?.title || 'Unassigned';
  if(key==='amount') return '₹'+Number(value).toLocaleString('en-IN');
  return value;
}


export function scholarDirectory(db) {
  const directory = new Map();
  for (const lesson of db.classes) {
    const key = scholarKey(lesson.teacher);
    if (!directory.has(key)) directory.set(key,{name:lesson.teacher,classes:[]});
    directory.get(key).classes.push(lesson);
  }
  for (const profile of db.scholars || []) {
    const key = scholarKey(profile.name);
    directory.set(key,{name:profile.name,profile,classes:directory.get(key)?.classes || []});
  }
  return [...directory.values()];
}

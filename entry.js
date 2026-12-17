// The instructor URL retains the storage, offline scope and links from version 0.1.0.
const learnerLink = /^#(?:task=|result=|unlock=|scan-task$)/.test(location.hash);
const target = new URL(learnerLink ? 'routewrite/' : 'test-instructor/', location.href);
if (learnerLink || /^#(?:share|submit)=/.test(location.hash)) target.hash = location.hash;
location.replace(target.href);

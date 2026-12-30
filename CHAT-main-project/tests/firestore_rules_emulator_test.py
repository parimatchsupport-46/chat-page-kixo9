import json,base64,time,requests
base='http://127.0.0.1:8099/v1/projects/demo-wassi-test/databases/(default)/documents/'
def b64(x):return base64.urlsafe_b64encode(json.dumps(x,separators=(',',':')).encode()).decode().rstrip('=')
def headers(uid):
 now=int(time.time()); payload={'iss':'https://securetoken.google.com/demo-wassi-test','aud':'demo-wassi-test','auth_time':now,'user_id':uid,'sub':uid,'iat':now,'exp':now+3600,'firebase':{'sign_in_provider':'anonymous','identities':{}}};return {'Authorization':'Bearer '+b64({'alg':'none','typ':'JWT'})+'.'+b64(payload)+'.','Content-Type':'application/json'}
def val(x):
 if isinstance(x,bool):return {'booleanValue':x}
 if isinstance(x,int):return {'integerValue':str(x)}
 if isinstance(x,str):return {'stringValue':x}
 if x is None:return {'nullValue':None}
 if isinstance(x,dict):return {'mapValue':{'fields':{k:val(v) for k,v in x.items()}}}
 raise TypeError(x)
def patch(uid,path,data,mask=None):
 params=[('updateMask.fieldPaths',m) for m in (mask or [])];return requests.patch(base+path,headers=headers(uid),json={'fields':{k:val(v) for k,v in data.items()}},params=params,timeout=10)
def get(uid,path):return requests.get(base+path,headers=headers(uid),timeout=10)
def check(name,response,allowed):
 ok=200<=response.status_code<300
 print(name,response.status_code,'PASS' if ok==allowed else 'FAIL',flush=True)
 if ok!=allowed:print(response.text[:1800]);raise SystemExit(1)
admin='SDjExWySqgNIEH1qb3KG0Zmxe912';a='guest-A';b='guest-B'
id='v2_11111111-1111-4111-8111-111111111111'
profile={'name':'Visitor','mobile':'9876543210','email':'a@example.test','project':'starkbet'}
check('owner create',patch(a,'chats/'+id+'',{'ownerUid':a,'profile':profile,'createdAt':100,'updatedAt':100,'lastMessage':None,'unread':0}),True)
check('owner read',get(a,'chats/'+id+''),True)
guest_id='v2_22222222-2222-4222-8222-222222222222'
check('direct guest create',patch(a,'chats/'+guest_id,{'ownerUid':a,'userUid':'1D54TD','createdAt':100,'updatedAt':100,'lastMessage':None,'unread':0}),True)
check('direct guest read',get(a,'chats/'+guest_id),True)
check('other direct guest read denied',get(b,'chats/'+guest_id),False)
check('direct guest without uid denied',patch(b,'chats/v2_33333333-3333-4333-8333-333333333333',{'ownerUid':b,'createdAt':100,'updatedAt':100,'lastMessage':None,'unread':0}),False)
check('other user read denied',get(b,'chats/'+id+''),False)
check('anonymous collection list denied',get(a,'chats'),False)
check('admin collection list allowed',get(admin,'chats'),True)
check('other cannot take ownership',patch(b,'chats/'+id+'',{'ownerUid':b},['ownerUid']),False)
check('owner cannot unblock/change owner',patch(a,'chats/'+id+'',{'blocked':False},['blocked']),False)
check('owner cannot create support message',patch(a,'chats/'+id+'/messages/fake',{'from':'support','text':'fake'}),False)
check('owner can create user message',patch(a,'chats/'+id+'/messages/user1',{'from':'user','text':'hello','status':'sent'}),True)
check('other cannot read message',get(b,'chats/'+id+'/messages/user1'),False)
check('admin can write support',patch(admin,'chats/'+id+'/messages/support1',{'from':'support','text':'welcome','status':'sent'}),True)
check('owner cannot alter support text',patch(a,'chats/'+id+'/messages/support1',{'text':'fake'},['text']),False)
check('owner can read support msg',patch(a,'chats/'+id+'/messages/support1',{'status':'read'},['status']),True)
check('owner can edit own message',patch(a,'chats/'+id+'/messages/user1',{'text':'edit'},['text']),True)
check('admin settings write',patch(admin,'settings/app',{'label':'safe test'}),True)
check('user settings denied',get(a,'settings/app'),False)
check('client notification state denied',get(a,'telegramNotifications/test'),False)
check('admin can create legacy',patch(admin,'chats/legacy',{'profile':profile,'ownerUid':a,'updatedAt':100}),True)
check('admin can read legacy',get(admin,'chats/legacy'),True)
check('visitor legacy denied',get(a,'chats/legacy'),False)
check('admin block',patch(admin,'chats/'+id+'',{'blocked':True},['blocked']),True)
check('blocked owner cannot send',patch(a,'chats/'+id+'/messages/user2',{'from':'user','text':'hello'}),False)
print('ALL EMULATOR CHECKS PASSED')

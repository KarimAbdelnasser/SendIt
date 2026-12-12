/* ============================================================
   SendIt 3.0 — web client. Vanilla, no build step.
   Sections: icons · i18n · state · utils · theme/lang · api ·
   toasts/menus/modals · auth · sockets · list · conversation ·
   messages · composer · new chat · settings · info · push · boot
   ============================================================ */

/* ------------------------------------------------------------- icons */
const P = {
  chats:'<path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5Z"/>',
  star:'<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9Z"/>',
  archive:'<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v10a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V9M10 13.5h4"/>',
  gear:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
  compose:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  group:'<circle cx="9" cy="8" r="3.4"/><path d="M2.8 20c.9-3.3 3.2-5 6.2-5s5.3 1.7 6.2 5M16 5.2a3.4 3.4 0 0 1 0 5.9M17.8 15.3c1.8.7 3 2.2 3.5 4.7"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>',
  back:'<path d="m14.5 5-7 7 7 7"/>',
  info:'<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.2M12 7.8h.01"/>',
  dots:'<circle cx="12" cy="5" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.4" fill="currentColor" stroke="none"/>',
  chevDown:'<path d="m6 9.5 6 6 6-6"/>', chevUp:'<path d="m6 14.5 6-6 6 6"/>',
  pin:'<path d="M9 4h6l-1 6 3.5 3.5H6.5L10 10Z"/><path d="M12 13.5V21"/>',
  smile:'<circle cx="12" cy="12" r="8.6"/><path d="M8.4 14.2a4.6 4.6 0 0 0 7.2 0M9 9.6h.01M15 9.6h.01"/>',
  clip:'<path d="m20.5 12.3-8.6 8.6a5.2 5.2 0 0 1-7.4-7.4l8.5-8.5a3.5 3.5 0 0 1 4.9 4.9l-8.4 8.5a1.75 1.75 0 0 1-2.5-2.5l7.6-7.6"/>',
  mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.2 11a6.8 6.8 0 0 0 13.6 0M12 17.8V21M8.8 21h6.4"/>',
  send:'<path d="M21.5 2.5 11 13M21.5 2.5 15 21.5l-4-8.5-8.5-4Z"/>',
  trash:'<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/>',
  reply:'<path d="M9.5 7 4.5 12l5 5"/><path d="M4.5 12H14a5.5 5.5 0 0 1 5.5 5.5V20"/>',
  forward:'<path d="m14.5 7 5 5-5 5"/><path d="M19.5 12H10a5.5 5.5 0 0 0-5.5 5.5V20"/>',
  copy:'<rect x="9" y="9" width="11.5" height="11.5" rx="2.5"/><path d="M5.5 15h-1A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5v1"/>',
  edit:'<path d="M16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4.2 1.2L5 16Z"/>',
  check:'<path d="m4.5 12.5 5 5 10-11"/>',
  eye:'<path d="M2.5 12S6 5.2 12 5.2 21.5 12 21.5 12 18 18.8 12 18.8 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3.2"/>',
  eyeOff:'<path d="M4 4l16 16M9.9 6.2A9.4 9.4 0 0 1 12 5.2c6 0 9.5 6.8 9.5 6.8a17.6 17.6 0 0 1-3 3.7M6 8A16.9 16.9 0 0 0 2.5 12S6 18.8 12 18.8c1.2 0 2.3-.3 3.3-.7"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19"/>',
  moon:'<path d="M20.5 14.5A8.7 8.7 0 1 1 9.5 3.5a7.2 7.2 0 0 0 11 11Z"/>',
  bell:'<path d="M6 16.5v-5a6 6 0 0 1 12 0v5l1.6 3H4.4Z"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/>',
  bellOff:'<path d="M4 4l16 16M9.5 5.3A6 6 0 0 1 18 11.5v5l1.6 3H8.4M6 10.5v1L4.4 19.5h4.2M10 20a2.2 2.2 0 0 0 4 0"/>',
  lock:'<rect x="5" y="11" width="14" height="9.5" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  globe:'<circle cx="12" cy="12" r="8.8"/><path d="M3.2 12h17.6M12 3.2a13.6 13.6 0 0 1 0 17.6 13.6 13.6 0 0 1 0-17.6Z"/>',
  user:'<circle cx="12" cy="8" r="3.6"/><path d="M5 20.2c1.5-3.5 4-5.2 7-5.2s5.5 1.7 7 5.2"/>',
  camera:'<path d="M4 8.5h2.6L8.4 5.5h7.2l1.8 3H20v10.5H4Z"/><circle cx="12" cy="13.5" r="3.3"/>',
  download:'<path d="M12 3.5v11M7.5 10.5 12 15l4.5-4.5M4.5 20h15"/>',
  clock:'<circle cx="12" cy="12" r="8.6"/><path d="M12 7.5V12l3 2"/>',
  play:'<path d="M7 4.8v14.4L19 12Z" fill="currentColor" stroke="none"/>',
  pause:'<rect x="6" y="4.5" width="4" height="15" rx="1.2" fill="currentColor" stroke="none"/><rect x="14" y="4.5" width="4" height="15" rx="1.2" fill="currentColor" stroke="none"/>',
  image:'<rect x="3" y="4.5" width="18" height="15" rx="3"/><path d="m4 17 5-5 4 4 3-3 4 4"/><circle cx="9" cy="9" r="1.6"/>',
  logout:'<path d="M14 4h5a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 19 20h-5M10 8l-4 4 4 4M6 12h10"/>',
  eraser:'<path d="m7 20-3.2-3.2a1.8 1.8 0 0 1 0-2.5L14 4.1a1.8 1.8 0 0 1 2.5 0l3.4 3.4a1.8 1.8 0 0 1 0 2.5L12.6 17.3"/><path d="M7.5 20h12"/>',
  unread:'<circle cx="12" cy="12" r="4.5" fill="currentColor" stroke="none"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  shield:'<path d="M12 3 5 5.6v5.6c0 4.5 3 7.7 7 9.3 4-1.6 7-4.8 7-9.3V5.6Z"/><path d="m9 11.6 2.2 2.2L15.4 9.6"/>',
};
const icon = (name, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;
document.querySelectorAll('[data-icon]').forEach((n) => { n.innerHTML = icon(n.dataset.icon, n.dataset.icon === 'back' ? 'flip-rtl' : ''); });

/* ------------------------------------------------------------- i18n */
const STR = {
en:{heroTitle:'Messages that<br /><em>actually arrive.</em>',heroSub:'One account for the web and the Android app. Text, photos and voice notes — same thread, same read state, everywhere.',
heroMsg1:'Did the deploy land? 👀',heroMsg2:'Live. Reactions, pins, voice notes — all of it.',
heroP1t:'Live in the same second',heroP1s:'Send on the phone, it is already open on the web.',
heroP2t:'Groups that behave',heroP2s:'Reactions, replies, pins, receipts. No mystery states.',
heroP3t:'Yours to leave',heroP3s:'Delete the account and the messages go with it.',
welcomeBack:'Welcome back',signInSub:'Sign in to pick up where you left off.',createSub:'Create your account in under a minute.',
signIn:'Sign in',createAccount:'Create account',emailOrUsername:'Email or username',emailOrUsernamePh:'you@example.com',
password:'Password',displayName:'Name',namePh:'Your name',username:'Username',usernameHint:'3–24 letters, numbers, dots or underscores.',
email:'Email',passwordHint:'At least 8 characters.',privacy:'Privacy',deleteAccountLink:'Delete account',
chats:'Chats',starred:'Starred',archived:'Archived',settings:'Settings',profile:'Profile',
searchPh:'Search chats & messages',all:'All',unread:'Unread',groups:'Groups',
nothingOpen:'Nothing open',nothingOpenSub:'Pick a conversation, or start one. Everything you send here lands on the Android app in the same second.',
newMessage:'New message',newGroup:'New group',messagePh:'Message',searchInChatPh:'Search in this conversation',
pinnedMessage:'Pinned message',addCaption:'Add a caption below, then send',recordingHint:'Recording…',
online:'Online',typing:'typing…',isTyping:'is typing',lastSeenNow:'Last seen just now',lastSeenMin:'Last seen {n}m ago',
lastSeenAt:'Last seen {t}',offline:'Offline',members:'{n} members',you:'You',draft:'Draft:',
photo:'Photo',voiceMessage:'Voice message',noMessages:'No messages yet',deletedMsg:'This message was deleted',
forwarded:'Forwarded',edited:'edited',today:'Today',yesterday:'Yesterday',
reply:'Reply',react:'React',forward:'Forward',pin:'Pin',unpin:'Unpin',star:'Star',unstar:'Unstar',copy:'Copy',
edit:'Edit',delete:'Delete',deleteForMe:'Delete for me',deleteForEveryone:'Delete for everyone',
cancel:'Cancel',save:'Save',create:'Create',close:'Close',copied:'Copied to clipboard',
replyingTo:'Replying to {name}',editingMessage:'Editing message',forwardTo:'Forward to…',forwardedToast:'Message forwarded',
pinnedToast:'Message pinned',unpinnedToast:'Message unpinned',starredToast:'Added to starred',unstarredToast:'Removed from starred',
archivedToast:'Chat archived',unarchivedToast:'Chat unarchived',mutedToast:'Notifications muted',unmutedToast:'Notifications unmuted',
chatCleared:'Chat cleared',clearChat:'Clear chat',clearChatText:'Delete all messages in this conversation for you? This cannot be undone.',
archive:'Archive',unarchive:'Unarchive',mute:'Mute notifications',unmute:'Unmute',mute8h:'Mute for 8 hours',muteWeek:'Mute for 1 week',muteAlways:'Mute always',
markUnread:'Mark as unread',markRead:'Mark as read',pinChat:'Pin chat',unpinChat:'Unpin chat',
pinnedChats:'Pinned',allChats:'All chats',messageResults:'Messages',chatResults:'Chats',noResults:'No results for “{q}”',
emptyChatsT:'No conversations yet',emptyChatsS:'Start your first chat — it will show up here, live on every device.',
emptyStarredT:'Nothing starred',emptyStarredS:'Star a message to keep it here for later. Long-press or right-click any message.',
emptyArchivedT:'No archived chats',emptyArchivedS:'Archived chats live here, out of the way but never deleted.',
emptyUnreadT:'All caught up',emptyUnreadS:'No unread conversations. Nice.',
emptyGroupsT:'No groups yet',emptyGroupsS:'Create a group and bring everyone into one thread.',
searchPeoplePh:'Search by name or username',noPeople:'No one found.',groupName:'Group name',groupNamePh:'e.g. Weekend crew',
addPeople:'Add people',createGroup:'Create group',selectPeople:'Select at least one person.',directHint:'Tap a person to start chatting, or select several for a group.',
groupInfo:'Group info',contactInfo:'Contact info',about:'About',addMember:'Add member',leaveGroup:'Leave group',
leaveText:'You will stop receiving messages from this group.',leave:'Leave',renameGroup:'Group name',
sharedMedia:'Shared media',pinnedMessages:'Pinned messages',noPinned:'No pinned messages yet.',
owner:'Owner',admin:'Admin',memberAdded:'Member added',search:'Search',info:'Info',more:'More options',
appearance:'Appearance',theme:'Theme',light:'Light',dark:'Dark',system:'System',language:'Language',
privacySection:'Privacy',lastSeen:'Last seen',onlineStatus:'Online status',readReceipts:'Read receipts',
everyone:'Everyone',nobody:'Nobody',readReceiptsSub:'Let others see when you have read their messages',
lastSeenSub:'Who can see when you were last active',onlineSub:'Who can see when you are online',
notifications:'Notifications',enableNotifications:'Enable notifications',notificationsSub:'Get notified about new messages on this device',
notificationsOn:'Notifications are on',account:'Account',changePassword:'Change password',currentPassword:'Current password',
newPassword:'New password',passwordChanged:'Password changed',signOut:'Sign out',deleteAccount:'Delete my account',
deleteAccountText:'Your account and messages are removed for everyone. This cannot be undone.',
profileSaved:'Profile saved',photoUpdated:'Photo updated',changePhoto:'Change photo',usernameLabel:'Username',
aboutLabel:'About',aboutPh:'Hey there! I am using SendIt.',saveProfile:'Save profile',
settingsSaved:'Settings saved',sendFailed:'Could not send. Tap retry.',retry:'Retry',sending:'Sending',
micDenied:'Microphone permission was refused.',voiceUnsupported:'Voice recording is not supported in this browser.',
uploading:'Uploading…',resultsCount:'{i} of {n}',noMatches:'No matches',recent:'Recent',emoji:'Emoji',
attachPhoto:'Attach a photo',recordVoice:'Record a voice note',send:'Send',back:'Back',
deleteMsgText:'Delete this message?',editWindow:'Messages can only be edited within 15 minutes.',
welcomeToast:'Welcome to SendIt 3.0',sessionExpired:'Session expired. Please sign in again.',
requiredField:'This field is required.',invalidEmail:'Enter a valid email address.',invalidUsername:'3–24 letters, numbers, dots or underscores.',
shortPassword:'Password must be at least 8 characters.',showPassword:'Show password',hidePassword:'Hide password',
toggleTheme:'Toggle theme',playVoice:'Play voice message',pauseVoice:'Pause voice message',download:'Download',
starredFrom:'in {name}',jumpFailed:'Open the chat to see this message.',loadOlder:'Loading earlier messages…',
newMessagesBelow:'{n} new',scrollBottom:'Scroll to bottom',messageOptions:'Message options',chatOptions:'Chat options'},
ar:{heroTitle:'رسايل<br /><em>بتوصل فعلاً.</em>',heroSub:'حساب واحد للويب والأندرويد. نصوص وصور ورسايل صوتية — نفس المحادثة ونفس حالة القراءة في كل مكان.',
heroMsg1:'الديبلوي وصل؟ 👀',heroMsg2:'لايف. ريأكشنز وتثبيت ورسايل صوتية — كله شغال.',
heroP1t:'لايف في نفس الثانية',heroP1s:'ابعت من الموبايل، تلاقيها مفتوحة على الويب.',
heroP2t:'جروبات محترمة',heroP2s:'ريأكشنز وردود وتثبيت وإيصالات قراءة. مفيش حالات غامضة.',
heroP3t:'تقدر تمشي أي وقت',heroP3s:'امسح حسابك والرسايل تتمسح معاه.',
welcomeBack:'أهلاً بعودتك',signInSub:'سجّل دخولك وكمل من حيث وقفت.',createSub:'اعمل حسابك في أقل من دقيقة.',
signIn:'تسجيل الدخول',createAccount:'إنشاء حساب',emailOrUsername:'البريد أو اسم المستخدم',emailOrUsernamePh:'you@example.com',
password:'كلمة المرور',displayName:'الاسم',namePh:'اسمك',username:'اسم المستخدم',usernameHint:'من ٣ لـ ٢٤ حرف أو رقم أو نقطة أو شرطة سفلية.',
email:'البريد الإلكتروني',passwordHint:'٨ أحرف على الأقل.',privacy:'الخصوصية',deleteAccountLink:'حذف الحساب',
chats:'المحادثات',starred:'المميزة',archived:'المؤرشفة',settings:'الإعدادات',profile:'الملف الشخصي',
searchPh:'ابحث في المحادثات والرسايل',all:'الكل',unread:'غير مقروء',groups:'الجروبات',
nothingOpen:'مفيش حاجة مفتوحة',nothingOpenSub:'اختار محادثة أو ابدأ واحدة جديدة. أي حاجة تبعتها هنا توصل تطبيق الأندرويد في نفس الثانية.',
newMessage:'رسالة جديدة',newGroup:'جروب جديد',messagePh:'اكتب رسالة',searchInChatPh:'ابحث في المحادثة دي',
pinnedMessage:'رسالة مثبتة',addCaption:'اكتب تعليق تحت وبعدين ابعت',recordingHint:'بيسجّل…',
online:'متصل الآن',typing:'بيكتب…',isTyping:'بيكتب',lastSeenNow:'آخر ظهور من لحظات',lastSeenMin:'آخر ظهور من {n} دقيقة',
lastSeenAt:'آخر ظهور {t}',offline:'غير متصل',members:'{n} عضو',you:'أنت',draft:'مسودة:',
photo:'صورة',voiceMessage:'رسالة صوتية',noMessages:'لسه مفيش رسايل',deletedMsg:'تم حذف هذه الرسالة',
forwarded:'مُحوّلة',edited:'معدّلة',today:'النهاردة',yesterday:'امبارح',
reply:'رد',react:'تفاعل',forward:'تحويل',pin:'تثبيت',unpin:'إلغاء التثبيت',star:'تمييز بنجمة',unstar:'إزالة النجمة',copy:'نسخ',
edit:'تعديل',delete:'حذف',deleteForMe:'حذف عندي',deleteForEveryone:'حذف عند الكل',
cancel:'إلغاء',save:'حفظ',create:'إنشاء',close:'إغلاق',copied:'اتنسخ',
replyingTo:'بترد على {name}',editingMessage:'تعديل الرسالة',forwardTo:'حوّل إلى…',forwardedToast:'تم تحويل الرسالة',
pinnedToast:'تم تثبيت الرسالة',unpinnedToast:'اتشال التثبيت',starredToast:'اتضافت للمميزة',unstarredToast:'اتشالت من المميزة',
archivedToast:'اتأرشفت المحادثة',unarchivedToast:'رجعت من الأرشيف',mutedToast:'اتكتمت الإشعارات',unmutedToast:'رجعت الإشعارات',
chatCleared:'اتمسحت المحادثة',clearChat:'مسح المحادثة',clearChatText:'تمسح كل الرسايل في المحادثة دي عندك؟ مش هتقدر ترجعها.',
archive:'أرشفة',unarchive:'إلغاء الأرشفة',mute:'كتم الإشعارات',unmute:'إلغاء الكتم',mute8h:'كتم ٨ ساعات',muteWeek:'كتم أسبوع',muteAlways:'كتم دائماً',
markUnread:'تعليم كغير مقروء',markRead:'تعليم كمقروء',pinChat:'تثبيت المحادثة',unpinChat:'إلغاء تثبيت المحادثة',
pinnedChats:'المثبتة',allChats:'كل المحادثات',messageResults:'الرسايل',chatResults:'المحادثات',noResults:'مفيش نتايج لـ «{q}»',
emptyChatsT:'لسه مفيش محادثات',emptyChatsS:'ابدأ أول محادثة — هتظهر هنا، لايف على كل أجهزتك.',
emptyStarredT:'مفيش رسايل مميزة',emptyStarredS:'ميّز أي رسالة بنجمة عشان تلاقيها هنا بعدين. دوس مطولاً أو كليك يمين على أي رسالة.',
emptyArchivedT:'مفيش محادثات مؤرشفة',emptyArchivedS:'المحادثات المؤرشفة بتعيش هنا، بعيد عن عينك بس مش ممسوحة.',
emptyUnreadT:'كله مقروء',emptyUnreadS:'مفيش محادثات غير مقروءة. عاش.',
emptyGroupsT:'لسه مفيش جروبات',emptyGroupsS:'اعمل جروب ولمّ الكل في محادثة واحدة.',
searchPeoplePh:'ابحث بالاسم أو اسم المستخدم',noPeople:'مش لاقي حد.',groupName:'اسم الجروب',groupNamePh:'مثلاً: شلة الويك إند',
addPeople:'ضيف ناس',createGroup:'إنشاء الجروب',selectPeople:'اختار شخص واحد على الأقل.',directHint:'دوس على شخص عشان تبدأ محادثة، أو اختار كذا واحد لجروب.',
groupInfo:'معلومات الجروب',contactInfo:'معلومات جهة الاتصال',about:'نبذة',addMember:'إضافة عضو',leaveGroup:'مغادرة الجروب',
leaveText:'مش هيوصلك رسايل من الجروب ده تاني.',leave:'مغادرة',renameGroup:'اسم الجروب',
sharedMedia:'الوسائط المشتركة',pinnedMessages:'الرسايل المثبتة',noPinned:'مفيش رسايل مثبتة لسه.',
owner:'المالك',admin:'مشرف',memberAdded:'اتضاف العضو',search:'بحث',info:'معلومات',more:'خيارات أكتر',
appearance:'المظهر',theme:'السمة',light:'فاتح',dark:'غامق',system:'النظام',language:'اللغة',
privacySection:'الخصوصية',lastSeen:'آخر ظهور',onlineStatus:'حالة الاتصال',readReceipts:'إيصالات القراءة',
everyone:'الكل',nobody:'لا أحد',readReceiptsSub:'خلّي غيرك يشوف إمتى قريت رسايله',
lastSeenSub:'مين يقدر يشوف آخر نشاط ليك',onlineSub:'مين يقدر يشوف إنك متصل',
notifications:'الإشعارات',enableNotifications:'تفعيل الإشعارات',notificationsSub:'يوصلك تنبيه بالرسايل الجديدة على الجهاز ده',
notificationsOn:'الإشعارات شغالة',account:'الحساب',changePassword:'تغيير كلمة المرور',currentPassword:'كلمة المرور الحالية',
newPassword:'كلمة المرور الجديدة',passwordChanged:'اتغيرت كلمة المرور',signOut:'تسجيل الخروج',deleteAccount:'حذف حسابي',
deleteAccountText:'حسابك ورسايلك هيتمسحوا عند الكل. مش هتقدر ترجع في القرار ده.',
profileSaved:'اتحفظ الملف الشخصي',photoUpdated:'اتحدثت الصورة',changePhoto:'تغيير الصورة',usernameLabel:'اسم المستخدم',
aboutLabel:'نبذة',aboutPh:'أهلاً! أنا بستخدم SendIt.',saveProfile:'حفظ الملف الشخصي',
settingsSaved:'اتحفظت الإعدادات',sendFailed:'معرفناش نبعت. دوس إعادة المحاولة.',retry:'إعادة المحاولة',sending:'بيبعت',
micDenied:'اترفض إذن الميكروفون.',voiceUnsupported:'تسجيل الصوت مش مدعوم في المتصفح ده.',
uploading:'بيرفع…',resultsCount:'{i} من {n}',noMatches:'مفيش نتايج',recent:'الأخيرة',emoji:'إيموجي',
attachPhoto:'إرفاق صورة',recordVoice:'تسجيل رسالة صوتية',send:'إرسال',back:'رجوع',
deleteMsgText:'تحذف الرسالة دي؟',editWindow:'الرسايل تتعدل خلال ١٥ دقيقة بس.',
welcomeToast:'أهلاً بيك في SendIt 3.0',sessionExpired:'انتهت الجلسة. سجّل دخولك تاني.',
requiredField:'الحقل ده مطلوب.',invalidEmail:'اكتب بريد إلكتروني صحيح.',invalidUsername:'من ٣ لـ ٢٤ حرف أو رقم أو نقطة أو شرطة سفلية.',
shortPassword:'كلمة المرور لازم تكون ٨ أحرف على الأقل.',showPassword:'إظهار كلمة المرور',hidePassword:'إخفاء كلمة المرور',
toggleTheme:'تبديل السمة',playVoice:'تشغيل الرسالة الصوتية',pauseVoice:'إيقاف الرسالة الصوتية',download:'تنزيل',
starredFrom:'في {name}',jumpFailed:'افتح المحادثة عشان تشوف الرسالة.',loadOlder:'بيحمّل رسايل أقدم…',
newMessagesBelow:'{n} جديدة',scrollBottom:'النزول لآخر المحادثة',messageOptions:'خيارات الرسالة',chatOptions:'خيارات المحادثة'}};
let lang = localStorage.getItem('sendit.lang') || 'en';
const t = (k, vars) => { let s = (STR[lang] && STR[lang][k]) || STR.en[k] || k; if (vars) for (const [a, b] of Object.entries(vars)) s = s.replace(`{${a}}`, b); return s; };
const locale = () => (lang === 'ar' ? 'ar-EG' : 'en-US');

/* ------------------------------------------------------------- state */
const store = {
  token: localStorage.getItem('sendit.token') || null, me: null, conversations: [],
  activeId: null, messages: new Map(), cursors: new Map(), hasMore: new Map(),
  typing: new Map(), typingTimers: new Map(), socket: null, config: null,
  view: 'chats', filter: 'all', searchQ: '', globalResults: null, starred: null,
  pinned: [], replyTo: null, editing: null, attachFile: null, newBelow: 0,
  loadingOlder: false, infoOpen: false, chatSearch: { results: [], idx: -1, q: '' },
};
const el = (id) => document.getElementById(id);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ------------------------------------------------------------- utils */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const initials = (name) => (name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
function hashOf(s) { let h = 5381; const str = String(s || '?'); for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0; h ^= h >> 16; h = Math.imul(h, 2246822519) >>> 0; h ^= h >> 13; return h >>> 0; }
const gradClass = (name) => 'g' + (hashOf(name) % 8);
const NAME_COLORS = ['#6366f1','#0ea5e9','#0d9488','#d97706','#db2777','#9333ea','#0891b2','#e11d48'];
const nameColor = (id) => NAME_COLORS[hashOf(id) % 8];
function mediaUrl(url) { if (!url || url.startsWith('blob:') || url.startsWith('data:')) return url; return `${url}${url.includes('?') ? '&' : '?'}token=${encodeURIComponent(store.token || '')}`; }
function avatarHtml(url, name, cls = '') {
  if (url) return `<span class="avatar ${cls}" style="background-image:url('${esc(mediaUrl(url))}')"></span>`;
  return `<span class="avatar ${cls} ${gradClass(name)}">${esc(initials(name))}</span>`;
}
function applyAvatar(node, url, name) {
  node.className = node.className.replace(/\bg\d\b/g, '').trim();
  if (url) { node.style.backgroundImage = `url("${mediaUrl(url)}")`; node.textContent = ''; }
  else { node.style.backgroundImage = ''; node.classList.add(gradClass(name)); node.textContent = initials(name); }
}
const timeClock = (iso) => new Date(iso).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });
function timeShort(iso) {
  if (!iso) return '';
  const d = new Date(iso), now = new Date();
  if (d.toDateString() === now.toDateString()) return timeClock(iso);
  if (d.toDateString() === new Date(Date.now() - 864e5).toDateString()) return t('yesterday');
  if (now - d < 7 * 864e5) return d.toLocaleDateString(locale(), { weekday: 'short' });
  return d.toLocaleDateString(locale(), { month: 'short', day: 'numeric' });
}
function dayLabel(iso) {
  const d = new Date(iso);
  if (d.toDateString() === new Date().toDateString()) return t('today');
  if (d.toDateString() === new Date(Date.now() - 864e5).toDateString()) return t('yesterday');
  return d.toLocaleDateString(locale(), { weekday: 'long', month: 'long', day: 'numeric' });
}
function lastSeenLabel(iso) {
  if (!iso) return t('offline');
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60000) return t('lastSeenNow');
  if (diff < 3600000) return t('lastSeenMin', { n: Math.round(diff / 60000) });
  if (new Date(iso).toDateString() === new Date().toDateString()) return t('lastSeenAt', { t: timeClock(iso) });
  return t('lastSeenAt', { t: new Date(iso).toLocaleDateString(locale(), { month: 'short', day: 'numeric' }) });
}
const debounce = (fn, ms) => { let h; return (...a) => { clearTimeout(h); h = setTimeout(() => fn(...a), ms); }; };
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'c' + Date.now() + Math.random().toString(36).slice(2));
function linkify(text) {
  return esc(text).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
}
function highlight(text, q) {
  if (!q) return esc(text);
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return esc(text);
  return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
}
const drafts = () => { try { return JSON.parse(localStorage.getItem('sendit.drafts') || '{}'); } catch { return {}; } };
function setDraft(convId, text) { const d = drafts(); if (text) d[convId] = text; else delete d[convId]; localStorage.setItem('sendit.drafts', JSON.stringify(d)); }

/* ------------------------------------------------------------- theme + language */
let themePref = localStorage.getItem('sendit.theme') || 'system';
function applyTheme() {
  const dark = themePref === 'dark' || (themePref === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  el('meta-theme').content = dark ? '#0b0d24' : '#eceef6';
  const btn = el('auth-theme');
  if (btn) { btn.innerHTML = icon(dark ? 'sun' : 'moon'); btn.setAttribute('aria-label', t('toggleTheme')); btn.title = t('toggleTheme'); }
}
function setTheme(pref) { themePref = pref; localStorage.setItem('sendit.theme', pref); applyTheme(); }
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (themePref === 'system') applyTheme(); });

function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $$('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
  $$('[data-i18n-html]').forEach((n) => { n.innerHTML = t(n.dataset.i18nHtml); });
  $$('[data-i18n-ph]').forEach((n) => { n.placeholder = t(n.dataset.i18nPh); });
  el('auth-lang').textContent = lang === 'ar' ? 'English' : 'العربية';
  const regActive = $('.tabs').classList.contains('register');
  el('auth-heading').textContent = regActive ? t('createAccount') : t('welcomeBack');
  el('auth-tagline').textContent = regActive ? t('createSub') : t('signInSub');
  el('panel-title').textContent = t(store.view);
  const titles = { 'new-chat': t('newMessage'), 'new-group': t('newGroup'), 'chat-search-toggle': t('search'),
    'chat-info': t('info'), 'chat-menu': t('more'), back: t('back'), 'emoji-btn': t('emoji'),
    attach: t('attachPhoto'), send: t('send'), 'scroll-fab': t('scrollBottom'),
    'chat-search-prev': '↑', 'chat-search-next': '↓', 'chat-search-close': t('close'),
    'banner-cancel': t('cancel'), 'attach-remove': t('cancel'), 'rec-cancel': t('cancel'),
    'modal-close': t('close'), 'search-clear': t('close') };
  for (const [id, label] of Object.entries(titles)) { const n = el(id); if (n) { n.title = label; n.setAttribute('aria-label', label); } }
  $$('[data-pw]').forEach((b) => { const inp = b.parentElement.querySelector('input');
    b.innerHTML = icon(inp.type === 'password' ? 'eye' : 'eyeOff');
    b.setAttribute('aria-label', t(inp.type === 'password' ? 'showPassword' : 'hidePassword')); });
  applyTheme();
}
function setLang(next) {
  lang = next; localStorage.setItem('sendit.lang', lang); applyLang();
  if (store.me) { renderPanel(); renderHeader(); renderMessages({ keepScroll: true }); if (store.infoOpen) renderInfo(); }
}

/* ------------------------------------------------------------- api */
async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  if (store.token) headers.Authorization = `Bearer ${store.token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetch(path, { method, headers, body: payload });
  const text = await res.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch { /* non-JSON */ }
  if (!res.ok) throw new Error((data && data.error) || `Request failed (${res.status})`);
  return data;
}
function uploadMedia(file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/media');
    if (store.token) xhr.setRequestHeader('Authorization', `Bearer ${store.token}`);
    xhr.upload.onprogress = (e) => { if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100)); };
    xhr.onload = () => { let d = null; try { d = JSON.parse(xhr.responseText); } catch { /* */ }
      if (xhr.status >= 200 && xhr.status < 300) resolve(d); else reject(new Error((d && d.error) || `Upload failed (${xhr.status})`)); };
    xhr.onerror = () => reject(new Error('Upload failed'));
    const form = new FormData(); form.append('file', file); xhr.send(form);
  });
}

/* ------------------------------------------------------------- toasts / menus / modals */
function toast(text, ico = 'check') {
  const node = document.createElement('div');
  node.className = 'toast';
  node.innerHTML = `<span class="t-ico">${icon(ico)}</span><span>${esc(text)}</span>`;
  el('toasts').appendChild(node);
  setTimeout(() => { node.classList.add('leaving'); setTimeout(() => node.remove(), 260); }, 3000);
}
let closeMenuFn = null;
function closeMenu() { if (closeMenuFn) closeMenuFn(); }
function openMenu(x, y, items, opts = {}) {
  closeMenu();
  const menu = document.createElement('div');
  menu.className = 'menu'; menu.setAttribute('role', 'menu');
  if (opts.react) {
    const row = document.createElement('div'); row.className = 'menu-react';
    for (const emoji of opts.react.emojis) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = emoji;
      if (opts.react.picked && opts.react.picked.includes(emoji)) b.classList.add('picked');
      b.setAttribute('aria-label', `${t('react')} ${emoji}`);
      b.onclick = () => { closeMenu(); opts.react.onPick(emoji); };
      row.appendChild(b);
    }
    menu.appendChild(row);
  }
  const buttons = [];
  for (const item of items) {
    if (item.sep) { const s = document.createElement('div'); s.className = 'menu-sep'; menu.appendChild(s); continue; }
    if (item.labelOnly) { const s = document.createElement('div'); s.className = 'menu-label'; s.textContent = item.labelOnly; menu.appendChild(s); continue; }
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'menu-item' + (item.danger ? ' danger' : ''); b.setAttribute('role', 'menuitem');
    b.innerHTML = `${item.icon ? icon(item.icon) : ''}<span>${esc(item.label)}</span>`;
    b.onclick = () => { closeMenu(); item.action && item.action(); };
    menu.appendChild(b); buttons.push(b);
  }
  el('menu-root').appendChild(menu);
  const r = menu.getBoundingClientRect();
  menu.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px';
  menu.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
  let focusIdx = -1;
  const onKey = (e) => {
    if (e.key === 'Escape') { closeMenu(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      focusIdx = (focusIdx + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
      buttons.forEach((b, i) => b.classList.toggle('focused', i === focusIdx));
      buttons[focusIdx] && buttons[focusIdx].focus();
    }
  };
  const onDown = (e) => { if (!menu.contains(e.target)) closeMenu(); };
  document.addEventListener('keydown', onKey);
  setTimeout(() => document.addEventListener('pointerdown', onDown), 0);
  closeMenuFn = () => { menu.remove(); document.removeEventListener('keydown', onKey);
    document.removeEventListener('pointerdown', onDown); closeMenuFn = null; };
  return menu;
}
function openModal(title, build, { wide = false } = {}) {
  el('modal-title').textContent = title;
  $('.modal-card').classList.toggle('wide', wide);
  const body = el('modal-body'); body.innerHTML = ''; build(body);
  el('modal').hidden = false;
  const first = body.querySelector('input,textarea,button:not([hidden])');
  if (first && matchMedia('(pointer:fine)').matches) setTimeout(() => first.focus(), 60);
}
function closeModal() { el('modal').hidden = true; el('modal-body').innerHTML = ''; }
el('modal-close').addEventListener('click', closeModal);
el('modal').addEventListener('click', (e) => { if (e.target === el('modal')) closeModal(); });
function confirmDialog({ title, text, actions }) {
  openModal(title, (body) => {
    if (text) { const p = document.createElement('p'); p.className = 'confirm-text'; p.textContent = text; body.appendChild(p); }
    const wrap = document.createElement('div'); wrap.className = 'confirm-actions';
    for (const a of actions) {
      const b = document.createElement('button'); b.type = 'button';
      b.className = a.kind === 'danger' ? 'danger-btn' : a.kind === 'primary' ? 'primary' : 'ghost';
      b.textContent = a.label;
      b.onclick = async () => { closeModal(); if (a.action) await a.action(); };
      wrap.appendChild(b);
    }
    body.appendChild(wrap);
  });
}

/* ------------------------------------------------------------- conversation helpers */
const convById = (id) => store.conversations.find((c) => c.id === id) || null;
const activeConv = () => convById(store.activeId);
const convState = (c) => ({ archived: false, mutedUntil: null, pinned: false, markedUnread: false, ...(c && c.state) });
const isMuted = (c) => { const m = convState(c).mutedUntil; return !!m && new Date(m) > new Date(); };
const memberOf = (conv, userId) => (conv ? conv.members.find((m) => m.id === userId) : null);
const otherMember = (conv) => (conv && conv.type === 'direct' ? memberOf(conv, conv.otherUserId) : null);
/* Who is typing, as avatars only (no names): avatar info rides on the
   typing event itself, member data is the fallback.
   store.typing: conversationId -> Map(userId -> { avatarUrl, avatarInitials }). */
function typingUsers(conv) {
  const map = conv && store.typing.get(conv.id);
  if (!map || !map.size) return [];
  return [...map.entries()].map(([id, info]) => {
    const m = memberOf(conv, id);
    return {
      id,
      avatarUrl: (info && info.avatarUrl) || (m && m.avatarUrl) || null,
      avatarInitials: (info && info.avatarInitials) || initials(m && m.displayName),
    };
  });
}
function typingAvatarHtml(u) {
  if (u.avatarUrl) return avatarHtml(u.avatarUrl, u.avatarInitials, 'row-avatar');
  return `<span class="avatar row-avatar ${gradClass(u.id)}">${esc(u.avatarInitials)}</span>`;
}
function sortConversations() {
  store.conversations.sort((a, b) => {
    const pa = convState(a).pinned ? 1 : 0, pb = convState(b).pinned ? 1 : 0;
    if (pa !== pb) return pb - pa;
    return new Date(b.lastMessageAt || b.createdAt || 0) - new Date(a.lastMessageAt || a.createdAt || 0);
  });
}
function msgPreviewText(m) {
  if (!m) return '';
  if (m.deleted) return t('deletedMsg');
  if (m.type === 'image') return '🖼 ' + (m.text || t('photo'));
  if (m.type === 'voice') return '🎙 ' + t('voiceMessage');
  return m.text || '';
}
function normalizeMsg(m) {
  return { reactions: [], replyToMessage: null, editedAt: null, deleted: false, forwarded: false,
    pinned: false, starred: false, deliveredTo: [], readBy: [], text: '', ...m };
}
function upsertMessage(msg, { animate = false } = {}) {
  msg = normalizeMsg(msg);
  const list = store.messages.get(msg.conversationId);
  if (!list) return msg;
  let i = list.findIndex((m) => m.id === msg.id);
  if (i < 0 && msg.clientId) i = list.findIndex((m) => m.clientId && m.clientId === msg.clientId);
  if (i >= 0) { const wasTemp = String(list[i].id).startsWith('tmp-'); list[i] = { ...list[i], ...msg, _anim: animate || wasTemp ? list[i]._anim : false }; }
  else { msg._anim = animate; list.push(msg); list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); }
  return msg;
}
function patchMessage(convId, id, patch) {
  const list = store.messages.get(convId); if (!list) return;
  const m = list.find((x) => x.id === id); if (m) Object.assign(m, patch);
}
function bumpConversation(msg) {
  const conv = convById(msg.conversationId);
  if (!conv) { refreshConversations(); return; }
  conv.lastMessage = { text: msgPreviewText(msg), type: msg.type, senderId: msg.senderId, at: msg.createdAt };
  conv.lastMessageAt = msg.createdAt;
  sortConversations();
}

/* ------------------------------------------------------------- auth */
function showAuth() { el('auth').hidden = false; el('app').hidden = true; }
function showApp() {
  el('auth').hidden = true; el('app').hidden = false;
  applyAvatar(el('me-avatar'), store.me.avatarUrl, store.me.displayName);
  el('me-button').title = store.me.displayName;
}
$$('.tab').forEach((tab) => tab.addEventListener('click', () => {
  $$('.tab').forEach((x) => x.classList.toggle('active', x === tab));
  $('.tabs').classList.toggle('register', tab.dataset.tab === 'register');
  el('login-form').hidden = tab.dataset.tab !== 'login';
  el('register-form').hidden = tab.dataset.tab !== 'register';
  el('auth-heading').textContent = tab.dataset.tab === 'login' ? t('welcomeBack') : t('createAccount');
  el('auth-tagline').textContent = tab.dataset.tab === 'login' ? t('signInSub') : t('createSub');
}));
$$('[data-pw]').forEach((b) => b.addEventListener('click', () => {
  const inp = b.parentElement.querySelector('input');
  inp.type = inp.type === 'password' ? 'text' : 'password';
  b.innerHTML = icon(inp.type === 'password' ? 'eye' : 'eyeOff');
  b.setAttribute('aria-label', t(inp.type === 'password' ? 'showPassword' : 'hidePassword'));
  inp.focus();
}));
el('auth-lang').addEventListener('click', () => setLang(lang === 'ar' ? 'en' : 'ar'));
el('auth-theme').addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme === 'dark';
  setTheme(dark ? 'light' : 'dark');
});
function validateForm(form) {
  let ok = true;
  for (const input of form.querySelectorAll('input[required]')) {
    let msg = '';
    if (!input.value.trim()) msg = t('requiredField');
    else if (input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value)) msg = t('invalidEmail');
    else if (input.name === 'username' && !/^[a-zA-Z0-9_.]{3,24}$/.test(input.value)) msg = t('invalidUsername');
    else if (input.name === 'password' && form.id === 'register-form' && input.value.length < 8) msg = t('shortPassword');
    input.classList.toggle('invalid', !!msg);
    if (msg && ok) { const err = $('[data-error]', form); err.textContent = msg; err.hidden = false; input.focus(); }
    if (msg) ok = false;
  }
  return ok;
}
async function submitAuth(form, path, body) {
  const err = $('[data-error]', form); err.hidden = true;
  if (!validateForm(form)) return;
  const btn = form.querySelector('.primary');
  btn.disabled = true; btn.querySelector('.spinner').hidden = false;
  try {
    const data = await api(path, { method: 'POST', body });
    await beginSession(data);
    toast(t('welcomeToast'), 'chats');
  } catch (ex) { err.textContent = ex.message; err.hidden = false; }
  finally { btn.disabled = false; btn.querySelector('.spinner').hidden = true; }
}
el('login-form').addEventListener('submit', (e) => { e.preventDefault(); const f = e.currentTarget;
  submitAuth(f, '/api/auth/login', { identifier: f.identifier.value.trim(), password: f.password.value }); });
el('register-form').addEventListener('submit', (e) => { e.preventDefault(); const f = e.currentTarget;
  submitAuth(f, '/api/auth/register', { displayName: f.displayName.value.trim(), username: f.username.value.trim(),
    email: f.email.value.trim(), password: f.password.value }); });

async function beginSession({ token, user }) {
  store.token = token; store.me = user;
  localStorage.setItem('sendit.token', token);
  showApp(); connectSocket();
  renderPanelSkeleton();
  await refreshConversations();
  subscribeToPush();
}
function signOut() {
  localStorage.removeItem('sendit.token');
  store.token = null; store.me = null; store.conversations = []; store.messages.clear();
  store.activeId = null; store.starred = null;
  if (store.socket) { store.socket.disconnect(); store.socket = null; }
  el('app').classList.remove('chat-open', 'info-open');
  closeModal(); closeMenu(); showAuth();
}

/* ------------------------------------------------------------- sockets */
function connectSocket() {
  if (typeof io === 'undefined' || !store.token) return;
  if (store.socket) store.socket.disconnect();
  const socket = io({ auth: { token: store.token } });
  store.socket = socket;
  socket.on('connect', () => { if (store.activeId) socket.emit('read', { conversationId: store.activeId }); });
  socket.on('ready', ({ onlineUserIds = [] } = {}) => {
    const set = new Set(onlineUserIds);
    for (const c of store.conversations) for (const m of c.members) m.online = set.has(m.id);
    renderPanel(); renderHeader();
  });
  socket.on('presence', ({ userId, online, lastSeenAt }) => {
    for (const c of store.conversations) { const m = memberOf(c, userId);
      if (m) { m.online = online; if (lastSeenAt) m.lastSeenAt = lastSeenAt; } }
    renderPanel(); renderHeader();
  });
  socket.on('typing', ({ conversationId, userId, avatarUrl, avatarInitials, isTyping }) => {
    if (!store.me || userId === store.me.id) return;
    if (!store.typing.has(conversationId)) store.typing.set(conversationId, new Map());
    const map = store.typing.get(conversationId);
    const timerKey = conversationId + ':' + userId;
    clearTimeout(store.typingTimers.get(timerKey));
    if (isTyping) {
      const member = memberOf(convById(conversationId), userId);
      map.set(userId, {
        avatarUrl: avatarUrl || (member && member.avatarUrl) || null,
        avatarInitials: avatarInitials || initials(member && member.displayName),
      });
      // A missed stop event (disconnect, crash) must not leave a ghost typer.
      store.typingTimers.set(timerKey, setTimeout(() => {
        map.delete(userId); store.typingTimers.delete(timerKey);
        renderPanel(); if (store.activeId === conversationId) { renderHeader(); renderTypingBubble(); }
      }, 5000));
    } else { map.delete(userId); store.typingTimers.delete(timerKey); }
    renderPanel(); if (store.activeId === conversationId) { renderHeader(); renderTypingBubble(); }
  });
  socket.on('message:new', (raw) => {
    const msg = normalizeMsg(raw);
    const isMine = msg.senderId === store.me.id;
    const wasLoaded = store.messages.has(msg.conversationId);
    if (wasLoaded) upsertMessage(msg, { animate: true });
    bumpConversation(msg);
    const conv = convById(msg.conversationId);
    if (conv && !isMine && store.activeId !== msg.conversationId) {
      conv.unreadCount = (conv.unreadCount || 0) + 1;
      if (convState(conv).archived) { conv.state = { ...convState(conv), archived: false }; }
    }
    if (store.activeId === msg.conversationId) {
      const box = el('messages');
      const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 220;
      renderMessages({ scrollBottom: nearBottom || isMine, keepScroll: !nearBottom && !isMine });
      if (!nearBottom && !isMine) { store.newBelow++; updateScrollFab(); }
      markRead(msg.conversationId);
    }
    renderPanel();
    if (!isMine && store.activeId !== msg.conversationId) notify(msg);
  });
  socket.on('message:updated', (raw) => { upsertMessage(raw); if (store.activeId === raw.conversationId) renderMessages({ keepScroll: true }); });
  socket.on('message:edited', ({ message }) => { if (!message) return;
    upsertMessage(message); if (store.activeId === message.conversationId) renderMessages({ keepScroll: true }); });
  socket.on('message:reaction', ({ messageId, conversationId, reactions }) => {
    patchMessage(conversationId, messageId, { reactions });
    if (store.activeId === conversationId) renderMessages({ keepScroll: true });
  });
  socket.on('message:pinned', ({ messageId, conversationId, pinned }) => {
    patchMessage(conversationId, messageId, { pinned });
    if (store.activeId === conversationId) { renderMessages({ keepScroll: true }); loadPinned(); }
  });
  socket.on('message:deleted', ({ id, conversationId }) => {
    const list = store.messages.get(conversationId);
    if (list) { const m = list.find((x) => x.id === id);
      if (m) { m.deleted = true; m.text = ''; m.media = null; m.reactions = []; } }
    if (store.activeId === conversationId) renderMessages({ keepScroll: true });
    refreshConversations();
  });
  socket.on('messages:delivered', ({ messageIds = [], userId }) => {
    for (const list of store.messages.values()) for (const m of list)
      if (messageIds.includes(m.id) && userId && !m.deliveredTo.includes(userId)) m.deliveredTo.push(userId);
    if (store.activeId) renderMessages({ keepScroll: true });
  });
  socket.on('conversation:read', ({ conversationId, userId }) => {
    const list = store.messages.get(conversationId);
    if (list) for (const m of list) if (m.senderId === store.me.id && !m.readBy.includes(userId)) m.readBy.push(userId);
    if (store.activeId === conversationId) renderMessages({ keepScroll: true });
  });
  socket.on('conversation:new', () => refreshConversations());
  socket.on('conversation:updated', () => refreshConversations());
}

/* ------------------------------------------------------------- list panel */
async function refreshConversations() {
  try {
    const data = await api('/api/conversations');
    store.conversations = data.conversations || [];
    sortConversations(); renderPanel(); renderHeader();
    if (store.activeId && !convById(store.activeId)) closeConversation();
  } catch (err) { /* keep current list on transient failure */ }
}
function renderPanelSkeleton() {
  el('conversation-list').innerHTML = Array.from({ length: 7 }, () =>
    `<li class="sk-row"><span class="sk sk-avatar"></span><span class="sk-lines"><span class="sk sk-line w60"></span><span class="sk sk-line w85"></span></span></li>`).join('');
  el('panel-empty').hidden = true;
}
function emptyState(ico, title, sub, actionLabel, action) {
  const box = el('panel-empty');
  box.innerHTML = `<div class="es-art">${icon(ico)}</div><h3>${esc(title)}</h3><p>${esc(sub)}</p>` +
    (actionLabel ? `<button class="primary auto" type="button">${esc(actionLabel)}</button>` : '');
  box.hidden = false;
  if (action) box.querySelector('button').onclick = action;
}
const TICK = '<svg viewBox="0 0 16 11" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M1 6.5l3 3L10 2"/></svg>';
const TICK2 = '<svg viewBox="0 0 18 11" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M1 6.5l3 3L10 2"/><path d="M7 9.5l1 .5L17 2"/></svg>';
function convRow(conv, i) {
  const state = convState(conv);
  const other = otherMember(conv);
  const typingSet = store.typing.get(conv.id);
  const isTyping = typingSet && typingSet.size > 0;
  const draft = drafts()[conv.id];
  const unread = conv.unreadCount || (state.markedUnread ? 1 : 0);
  let preview;
  if (isTyping) preview = `<span class="conv-preview typing">${esc(t('typing'))}</span>`;
  else if (draft && conv.id !== store.activeId) preview = `<span class="conv-preview"><span class="draft-tag">${esc(t('draft'))}</span>${esc(draft)}</span>`;
  else if (conv.lastMessage) {
    const mine = conv.lastMessage.senderId === store.me.id;
    const who = conv.type === 'group' && !mine
      ? esc((memberOf(conv, conv.lastMessage.senderId) || {}).displayName?.split(' ')[0] || '') + ': ' : '';
    preview = `<span class="conv-preview">${mine ? `<span class="pv-ticks">${TICK2}</span>` : ''}${who}${esc(conv.lastMessage.text || msgPreviewText(conv.lastMessage))}</span>`;
  } else preview = `<span class="conv-preview">${esc(t('noMessages'))}</span>`;
  const li = document.createElement('li');
  li.className = 'conv' + (conv.id === store.activeId ? ' active' : '') + (unread ? ' unread-row' : '');
  li.style.animationDelay = Math.min(i * 28, 280) + 'ms';
  li.dataset.convId = conv.id;
  li.setAttribute('role', 'button'); li.tabIndex = 0;
  li.innerHTML = `
    <span class="avatar-wrap">${avatarHtml(conv.avatarUrl, conv.title)}${other && other.online ? '<span class="presence-dot"></span>' : ''}</span>
    <span class="conv-main">
      <span class="conv-name"><span class="conv-title-text">${esc(conv.title)}</span>
        ${conv.type === 'group' ? `<span class="member-chip">${icon('group')}${conv.members.length}</span>` : ''}
        ${state.pinned ? `<span class="mini-ico">${icon('pin')}</span>` : ''}
        ${isMuted(conv) ? `<span class="mini-ico">${icon('bellOff')}</span>` : ''}
      </span>${preview}
    </span>
    <span class="conv-side">
      <span class="conv-time">${conv.lastMessageAt ? esc(timeShort(conv.lastMessageAt)) : ''}</span>
      ${unread ? `<span class="badge${isMuted(conv) ? ' muted-badge' : ''}">${unread > 99 ? '99+' : unread}</span>` : ''}
    </span>
    <button class="conv-chevron" type="button" aria-label="${esc(t('chatOptions'))}">${icon('chevDown')}</button>`;
  li.addEventListener('click', (e) => { if (!e.target.closest('.conv-chevron')) openConversation(conv.id); });
  li.addEventListener('keydown', (e) => { if (e.key === 'Enter') openConversation(conv.id); });
  li.querySelector('.conv-chevron').addEventListener('click', (e) => {
    e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect();
    convMenu(conv, r.left - 190, r.bottom + 4);
  });
  li.addEventListener('contextmenu', (e) => { e.preventDefault(); convMenu(conv, e.clientX, e.clientY); });
  return li;
}
function renderPanel() {
  if (!store.me) return;
  const list = el('conversation-list');
  if (list.dataset.settled) list.classList.add('settled');
  requestAnimationFrame(() => { list.dataset.settled = '1'; });
  const empty = el('panel-empty');
  list.innerHTML = ''; empty.hidden = true;
  el('panel-title').textContent = t(store.view);
  $$('.rail-btn[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === store.view));
  el('filter-chips').hidden = store.view !== 'chats' || !!store.searchQ;
  el('panel-search').hidden = store.view === 'starred';
  const totalUnread = store.conversations.filter((c) => !convState(c).archived)
    .reduce((n, c) => n + (c.unreadCount || 0), 0);
  const railBadge = el('rail-unread');
  railBadge.hidden = !totalUnread; railBadge.textContent = totalUnread > 99 ? '99+' : totalUnread;

  if (store.view === 'starred') return renderStarred(list);
  const q = store.searchQ.trim().toLowerCase();
  let convs = store.conversations.filter((c) =>
    store.view === 'archived' ? convState(c).archived : !convState(c).archived);
  if (store.view === 'chats' && !q) {
    if (store.filter === 'unread') convs = convs.filter((c) => (c.unreadCount || 0) > 0 || convState(c).markedUnread);
    if (store.filter === 'groups') convs = convs.filter((c) => c.type === 'group');
  }
  if (q) convs = convs.filter((c) => c.title.toLowerCase().includes(q) ||
    c.members.some((m) => m.displayName.toLowerCase().includes(q) || (m.username || '').toLowerCase().includes(q)));

  const frag = document.createDocumentFragment();
  if (store.view === 'chats' && !q && store.filter === 'all') {
    const archivedCount = store.conversations.filter((c) => convState(c).archived).length;
    if (archivedCount) {
      const entry = document.createElement('li');
      entry.className = 'archived-entry';
      entry.innerHTML = `<span class="ae-ico">${icon('archive')}</span><span>${esc(t('archived'))}</span><span class="ae-count">${archivedCount}</span>`;
      entry.onclick = () => setView('archived');
      frag.appendChild(entry);
    }
    const pinned = convs.filter((c) => convState(c).pinned);
    const rest = convs.filter((c) => !convState(c).pinned);
    if (pinned.length) {
      const h = document.createElement('li'); h.className = 'list-section';
      h.innerHTML = `${icon('pin')}${esc(t('pinnedChats'))}`; frag.appendChild(h);
      pinned.forEach((c, i) => frag.appendChild(convRow(c, i)));
      if (rest.length) { const h2 = document.createElement('li'); h2.className = 'list-section';
        h2.textContent = t('allChats'); frag.appendChild(h2); }
    }
    rest.forEach((c, i) => frag.appendChild(convRow(c, i)));
  } else {
    if (q && convs.length) { const h = document.createElement('li'); h.className = 'list-section';
      h.textContent = t('chatResults'); frag.appendChild(h); }
    convs.forEach((c, i) => frag.appendChild(convRow(c, i)));
  }
  list.appendChild(frag);

  if (q && store.globalResults) {
    const h = document.createElement('li'); h.className = 'list-section'; h.textContent = t('messageResults');
    list.appendChild(h);
    if (!store.globalResults.length && !convs.length) {
      emptyState('search', t('noResults', { q: store.searchQ }), '', null);
    }
    store.globalResults.forEach((m, i) => list.appendChild(resultRow(m, i, store.searchQ)));
    return;
  }
  if (!q && !convs.length && !(store.view === 'chats' && store.conversations.some((c) => convState(c).archived))) {
    if (store.view === 'archived') emptyState('archive', t('emptyArchivedT'), t('emptyArchivedS'));
    else if (store.filter === 'unread') emptyState('check', t('emptyUnreadT'), t('emptyUnreadS'));
    else if (store.filter === 'groups') emptyState('group', t('emptyGroupsT'), t('emptyGroupsS'), t('newGroup'), () => openNewChat('group'));
    else emptyState('chats', t('emptyChatsT'), t('emptyChatsS'), t('newMessage'), () => openNewChat('direct'));
  }
}
function resultRow(m, i, q = '') {
  const conv = convById(m.conversationId);
  const sender = conv ? memberOf(conv, m.senderId) : null;
  const li = document.createElement('li');
  li.className = 'result-row'; li.style.animationDelay = Math.min(i * 28, 280) + 'ms';
  li.innerHTML = `${avatarHtml(conv ? conv.avatarUrl : null, conv ? conv.title : '?')}
    <span class="result-main">
      <span class="result-top"><b>${esc(conv ? conv.title : '')}</b><time>${esc(timeShort(m.createdAt))}</time></span>
      <span class="result-snippet">${sender && m.senderId !== store.me.id ? esc(sender.displayName.split(' ')[0]) + ': ' : ''}${highlight(msgPreviewText(m), q)}</span>
    </span>`;
  li.onclick = () => jumpToMessage(m.conversationId, m.id);
  return li;
}
async function renderStarred(list) {
  if (store.starred === null) {
    list.innerHTML = Array.from({ length: 5 }, () =>
      `<li class="sk-row"><span class="sk sk-avatar"></span><span class="sk-lines"><span class="sk sk-line w60"></span><span class="sk sk-line w85"></span></span></li>`).join('');
    try { const d = await api('/api/messages/starred'); store.starred = (d.messages || []).map(normalizeMsg); }
    catch { store.starred = []; }
    if (store.view !== 'starred') return;
    list.innerHTML = '';
  }
  if (!store.starred.length) { emptyState('star', t('emptyStarredT'), t('emptyStarredS')); return; }
  store.starred.forEach((m, i) => list.appendChild(resultRow(m, i)));
}
function setView(view) {
  store.view = view;
  const list = el('conversation-list');
  delete list.dataset.settled; list.classList.remove('settled');
  if (view === 'starred') store.starred = null;
  renderPanel();
  el('app').classList.remove('chat-open');
}
$$('.rail-btn[data-view]').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
$$('.chip-filter').forEach((chip) => chip.addEventListener('click', () => {
  $$('.chip-filter').forEach((c) => c.classList.toggle('active', c === chip));
  store.filter = chip.dataset.filter; renderPanel();
}));
const runGlobalSearch = debounce(async () => {
  const q = store.searchQ.trim();
  if (q.length < 2) { store.globalResults = null; renderPanel(); return; }
  try { const d = await api(`/api/messages/search?q=${encodeURIComponent(q)}`);
    if (store.searchQ.trim() === q) { store.globalResults = (d.messages || []).map(normalizeMsg); renderPanel(); } }
  catch { store.globalResults = []; renderPanel(); }
}, 280);
el('conversation-search').addEventListener('input', (e) => {
  store.searchQ = e.target.value;
  el('panel-search').classList.toggle('has-text', !!store.searchQ);
  el('search-clear').hidden = !store.searchQ;
  store.globalResults = null; renderPanel(); runGlobalSearch();
});
el('search-clear').addEventListener('click', () => {
  el('conversation-search').value = ''; store.searchQ = ''; store.globalResults = null;
  el('panel-search').classList.remove('has-text'); el('search-clear').hidden = true; renderPanel();
});

/* conversation context menu + state actions */
async function patchConvState(conv, patch, toastText, toastIcon) {
  const prev = conv.state;
  conv.state = { ...convState(conv), ...patch };
  sortConversations(); renderPanel(); renderHeader(); if (store.infoOpen) renderInfo();
  try {
    const d = await api(`/api/conversations/${conv.id}/state`, { method: 'PATCH', body: patch });
    if (d && d.conversation) Object.assign(conv, d.conversation);
    if (toastText) toast(toastText, toastIcon);
  } catch (err) { conv.state = prev; sortConversations(); renderPanel(); toast(err.message, 'x'); }
  renderPanel();
}
function muteItems(conv) {
  if (isMuted(conv)) return [{ label: t('unmute'), icon: 'bell', action: () =>
    patchConvState(conv, { mutedUntil: null }, t('unmutedToast'), 'bell') }];
  const until = (ms) => new Date(Date.now() + ms).toISOString();
  return [
    { label: t('mute8h'), icon: 'bellOff', action: () => patchConvState(conv, { mutedUntil: until(8 * 3600e3) }, t('mutedToast'), 'bellOff') },
    { label: t('muteWeek'), icon: 'bellOff', action: () => patchConvState(conv, { mutedUntil: until(7 * 86400e3) }, t('mutedToast'), 'bellOff') },
    { label: t('muteAlways'), icon: 'bellOff', action: () => patchConvState(conv, { mutedUntil: until(3650 * 86400e3) }, t('mutedToast'), 'bellOff') },
  ];
}
function convMenu(conv, x, y) {
  const state = convState(conv);
  openMenu(x, y, [
    { label: state.pinned ? t('unpinChat') : t('pinChat'), icon: 'pin',
      action: () => patchConvState(conv, { pinned: !state.pinned }) },
    ...(conv.unreadCount || state.markedUnread
      ? [{ label: t('markRead'), icon: 'check', action: () => { markRead(conv.id);
          patchConvState(conv, { markedUnread: false }); } }]
      : [{ label: t('markUnread'), icon: 'unread', action: () => patchConvState(conv, { markedUnread: true }) }]),
    { sep: true },
    ...muteItems(conv),
    { sep: true },
    { label: state.archived ? t('unarchive') : t('archive'), icon: 'archive',
      action: () => patchConvState(conv, { archived: !state.archived },
        state.archived ? t('unarchivedToast') : t('archivedToast'), 'archive') },
    { label: t('clearChat'), icon: 'eraser', danger: true, action: () => clearChat(conv) },
  ]);
}
function clearChat(conv) {
  confirmDialog({ title: t('clearChat'), text: t('clearChatText'), actions: [
    { label: t('clearChat'), kind: 'danger', action: async () => {
      try { await api(`/api/conversations/${conv.id}/clear`, { method: 'POST' });
        store.messages.set(conv.id, []); conv.lastMessage = null; conv.unreadCount = 0;
        if (store.activeId === conv.id) { renderMessages(); loadPinned(); }
        renderPanel(); toast(t('chatCleared'), 'eraser');
      } catch (err) { toast(err.message, 'x'); } } },
    { label: t('cancel') },
  ] });
}
async function markRead(conversationId) {
  const conv = convById(conversationId);
  if (conv) { conv.unreadCount = 0; if (convState(conv).markedUnread) conv.state = { ...convState(conv), markedUnread: false }; }
  renderPanel();
  try { await api(`/api/messages/read-all/${conversationId}`, { method: 'POST' }); } catch { /* offline ok */ }
  if (store.socket) store.socket.emit('read', { conversationId });
}

/* ------------------------------------------------------------- conversation */
async function openConversation(id, { focus = true } = {}) {
  const conv = convById(id); if (!conv) return;
  saveDraftOfActive();
  store.activeId = id; store.newBelow = 0;
  cancelReplyEdit(); clearAttach(); closeChatSearch();
  el('chat-placeholder').hidden = true;
  el('chat-body').hidden = false;
  el('app').classList.add('chat-open');
  renderPanel(); renderHeader(); restoreDraft(); updateSendBtn();
  const box = el('messages');
  if (!store.messages.has(id)) {
    box.innerHTML = `<div class="load-older"><span class="spinner"></span></div>`;
    try {
      const data = await api(`/api/conversations/${id}/messages?limit=40`);
      store.messages.set(id, (data.messages || []).map(normalizeMsg));
      store.cursors.set(id, data.nextCursor || null);
      store.hasMore.set(id, (data.messages || []).length >= 40);
    } catch (err) { store.messages.set(id, []); toast(err.message, 'x'); }
  }
  if (store.activeId !== id) return;
  renderMessages({ scrollBottom: true });
  loadPinned();
  markRead(id);
  if (store.infoOpen) renderInfo();
  if (focus && matchMedia('(pointer:fine)').matches) el('message-input').focus();
}
function closeConversation() {
  saveDraftOfActive();
  store.activeId = null;
  el('chat-body').hidden = true;
  el('chat-placeholder').hidden = false;
  el('app').classList.remove('chat-open');
  closeInfo(); renderPanel();
}
el('back').addEventListener('click', () => { saveDraftOfActive(); el('app').classList.remove('chat-open'); renderPanel(); });
async function jumpToMessage(convId, msgId) {
  await openConversation(convId, { focus: false });
  const node = $(`[data-msg-id="${CSS.escape(msgId)}"]`, el('messages'));
  if (node) { node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const bubble = node.querySelector('.msg'); bubble.classList.remove('flash'); void bubble.offsetWidth; bubble.classList.add('flash'); }
  else toast(t('jumpFailed'), 'search');
}
function renderHeader() {
  const conv = activeConv(); if (!conv || !store.me) return;
  applyAvatar(el('peer-avatar'), conv.avatarUrl, conv.title);
  el('peer-name').textContent = conv.title;
  const other = otherMember(conv);
  el('peer-presence').hidden = !(other && other.online);
  const sub = el('peer-sub');
  const typingSet = store.typing.get(conv.id);
  sub.className = 'peer-sub';
  if (typingSet && typingSet.size) {
    sub.classList.add('typing');
    sub.innerHTML = `<span class="typing-dots"><i></i><i></i><i></i></span>${esc(t('typing'))}`;
  } else if (conv.type === 'group') {
    const onlineCount = conv.members.filter((m) => m.online).length;
    sub.textContent = t('members', { n: conv.members.length }) + (onlineCount > 1 ? ` · ${onlineCount} ${t('online').toLowerCase()}` : '');
  } else if (other && other.online) { sub.classList.add('online'); sub.textContent = t('online'); }
  else sub.textContent = lastSeenLabel(other && other.lastSeenAt);
}
el('head-id').addEventListener('click', () => toggleInfo());
el('chat-info').addEventListener('click', () => toggleInfo());
el('chat-menu').addEventListener('click', (e) => {
  const conv = activeConv(); if (!conv) return;
  const r = e.currentTarget.getBoundingClientRect();
  const state = convState(conv);
  openMenu(r.right - 230, r.bottom + 6, [
    { label: t('info'), icon: 'info', action: () => toggleInfo(true) },
    { label: t('search'), icon: 'search', action: () => toggleChatSearch(true) },
    { label: state.pinned ? t('unpinChat') : t('pinChat'), icon: 'pin',
      action: () => patchConvState(conv, { pinned: !state.pinned }) },
    ...muteItems(conv),
    { sep: true },
    { label: state.archived ? t('unarchive') : t('archive'), icon: 'archive',
      action: () => patchConvState(conv, { archived: !state.archived },
        state.archived ? t('unarchivedToast') : t('archivedToast'), 'archive') },
    { label: t('clearChat'), icon: 'eraser', danger: true, action: () => clearChat(conv) },
  ]);
});

/* pinned bar */
let pinnedIdx = 0;
async function loadPinned() {
  const conv = activeConv(); if (!conv) return;
  try { const d = await api(`/api/conversations/${conv.id}/pinned`);
    store.pinned = (d.messages || []).map(normalizeMsg); }
  catch { store.pinned = (store.messages.get(conv.id) || []).filter((m) => m.pinned); }
  renderPinnedBar();
  if (store.infoOpen) renderInfo();
}
function renderPinnedBar() {
  const bar = el('pinned-bar');
  if (!store.pinned.length) { bar.hidden = true; return; }
  pinnedIdx = Math.min(pinnedIdx, store.pinned.length - 1);
  const m = store.pinned[pinnedIdx];
  el('pinned-preview').textContent = msgPreviewText(m);
  el('pinned-count').textContent = store.pinned.length > 1 ? `${pinnedIdx + 1}/${store.pinned.length}` : '';
  bar.hidden = false;
}
el('pinned-bar').addEventListener('click', () => {
  if (!store.pinned.length) return;
  const m = store.pinned[pinnedIdx];
  jumpToMessage(m.conversationId, m.id);
  pinnedIdx = (pinnedIdx + 1) % store.pinned.length;
  setTimeout(renderPinnedBar, 350);
});

/* ------------------------------------------------------------- messages render */
function ticksFor(msg, conv) {
  if (msg._failed) return `<span class="send-state">${icon('x')}</span>`;
  if (String(msg.id).startsWith('tmp-')) return `<span class="send-state">${icon('clock')}</span>`;
  const others = conv.members.filter((m) => m.id !== store.me.id).map((m) => m.id);
  const read = others.length && others.every((id) => msg.readBy.includes(id));
  const delivered = msg.deliveredTo.some((id) => others.includes(id)) || msg.readBy.length > 0;
  if (read) return `<span class="ticks read">${TICK2}</span>`;
  if (delivered) return `<span class="ticks">${TICK2}</span>`;
  return `<span class="ticks">${TICK}</span>`;
}
function waveBars(seedStr, count = 30) {
  let h = hashOf(seedStr) || 7; let out = '';
  for (let i = 0; i < count; i++) { h = (h * 31 + 17) % 100;
    out += `<i style="height:${5 + Math.round((h / 100) * 19)}px"></i>`; }
  return out;
}
const fmtDur = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function quoteHtml(msg, conv) {
  const q = msg.replyToMessage; if (!q) return '';
  const sender = memberOf(conv, q.senderId);
  const name = q.senderId === store.me.id ? t('you') : (sender ? sender.displayName : '');
  const text = q.deleted ? t('deletedMsg') : msgPreviewText(q);
  return `<button type="button" class="quote" data-quote="${esc(q.id)}"><b>${esc(name)}</b><span>${esc(text)}</span></button>`;
}
function messageHtml(msg, conv, { groupedPrev, groupedNext }) {
  const mine = msg.senderId === store.me.id;
  const sender = memberOf(conv, msg.senderId);
  const showAvatar = conv.type === 'group' && !mine;
  let inner = '';
  if (msg.forwarded && !msg.deleted) inner += `<span class="fwd-label">${icon('forward')}${esc(t('forwarded'))}</span>`;
  if (conv.type === 'group' && !mine && !groupedPrev && !msg.deleted)
    inner += `<div class="sender" style="color:${nameColor(msg.senderId)}">${esc(sender ? sender.displayName : '')}</div>`;
  inner += quoteHtml(msg, conv);
  if (msg.deleted) inner += `<div class="body">${esc(t('deletedMsg'))}</div>`;
  else if (msg.type === 'image' && msg.media) {
    inner += `<img class="attachment" src="${esc(mediaUrl(msg.media.url))}" alt="${esc(t('photo'))}" loading="lazy" data-full="${esc(mediaUrl(msg.media.url))}" data-cap="${esc(msg.text || '')}" />`;
    if (msg._uploading != null) inner += `<span class="upload-overlay"><span class="upload-ring" style="--p:${msg._uploading}"><span>${msg._uploading}%</span></span></span>`;
    if (msg.text) inner += `<div class="body">${linkify(msg.text)}</div>`;
  } else if (msg.type === 'voice' && msg.media) {
    const secs = Math.max(1, Math.round((msg.media.durationMs || 1000) / 1000));
    const playing = voiceState.id === msg.id && !voiceState.audio.paused;
    inner += `<div class="voice" data-voice="${esc(msg.id)}">
      ${avatarHtml(sender ? sender.avatarUrl : null, sender ? sender.displayName : '?', 'v-avatar')}
      <button type="button" class="play" data-play="${esc(msg.id)}" aria-label="${esc(t(playing ? 'pauseVoice' : 'playVoice'))}">${icon(playing ? 'pause' : 'play')}</button>
      <span class="voice-main"><span class="wave" data-wave="${esc(msg.id)}">${waveBars(msg.id)}</span>
      <span class="voice-sub"><span data-vtime="${esc(msg.id)}">${fmtDur(voiceState.id === msg.id ? voiceState.audio.currentTime : secs)}</span>
      <button type="button" class="speed-btn" data-speed="${esc(msg.id)}">${voiceState.id === msg.id ? voiceState.rate : 1}×</button></span></span></div>`;
  } else inner += `<div class="body">${linkify(msg.text)}</div>`;
  inner += `<div class="meta">${msg.starred ? `<span class="star-mark">${icon('star')}</span>` : ''}
    ${msg.pinned ? `<span class="star-mark">${icon('pin')}</span>` : ''}
    ${msg.editedAt && !msg.deleted ? `<span class="edited">${esc(t('edited'))}</span>` : ''}
    <span>${esc(timeClock(msg.createdAt))}</span>${mine ? ticksFor(msg, conv) : ''}</div>`;
  if (msg._failed) inner += `<button type="button" class="retry-btn" data-retry="${esc(msg.id)}">${esc(t('retry'))}</button>`;
  const reactions = (msg.reactions || []).filter((r) => r.count > 0);
  const reactionsHtml = reactions.length ? `<div class="reactions">${reactions.map((r) =>
    `<button type="button" class="reaction-pill${r.userIds && r.userIds.includes(store.me.id) ? ' mine' : ''}" data-react="${esc(r.emoji)}" data-msg="${esc(msg.id)}">${esc(r.emoji)}${r.count > 1 ? `<b>${r.count}</b>` : ''}</button>`).join('')}</div>` : '';
  const groupCls = groupedPrev && groupedNext ? ' grouped-mid' : groupedPrev ? ' grouped-last' : '';
  const quick = msg.deleted ? '' : `<div class="msg-actions">
    ${['❤️','😂','👍'].map((e) => `<button type="button" data-quick="${e}" data-msg="${esc(msg.id)}" aria-label="${esc(t('react'))} ${e}">${e}</button>`).join('')}
    <button type="button" data-quick-reply="${esc(msg.id)}" aria-label="${esc(t('reply'))}">${icon('reply')}</button>
    <button type="button" data-quick-menu="${esc(msg.id)}" aria-label="${esc(t('messageOptions'))}">${icon('chevDown')}</button></div>`;
  return `<div class="msg-row ${mine ? 'mine' : 'theirs'}${groupedPrev ? ' grouped' : ''}" data-msg-id="${esc(msg.id)}">
    ${showAvatar ? (groupedNext ? `<span class="avatar row-avatar ghost-av"></span>`
      : avatarHtml(sender ? sender.avatarUrl : null, sender ? sender.displayName : '?', 'row-avatar')) : ''}
    <div class="msg-col"><div class="msg ${mine ? 'mine' : 'theirs'}${groupCls}${msg.type === 'image' && !msg.deleted ? ' has-media' : ''}${msg.deleted ? ' deleted' : ''}${msg._failed ? ' failed' : ''}${msg._anim ? ' enter' : ''}">${quick}${inner}</div>${reactionsHtml}</div>
  </div>`;
}
function renderMessages({ scrollBottom = false, keepScroll = false } = {}) {
  const conv = activeConv(); const box = el('messages');
  if (!conv) return;
  const prevTop = box.scrollTop, prevHeight = box.scrollHeight;
  const msgs = store.messages.get(conv.id) || [];
  let html = store.loadingOlder ? `<div class="load-older"><span class="spinner"></span></div>` : '';
  let lastDay = '';
  msgs.forEach((msg, idx) => {
    const day = new Date(msg.createdAt).toDateString();
    if (day !== lastDay) { html += `<div class="day-sep">${esc(dayLabel(msg.createdAt))}</div>`; lastDay = day; }
    if (msg.type === 'system') { html += `<div class="system-row"><span class="system-pill">${esc(msg.text)}</span></div>`; return; }
    const prev = msgs[idx - 1], next = msgs[idx + 1];
    const sameDayPrev = prev && new Date(prev.createdAt).toDateString() === day;
    const groupedPrev = sameDayPrev && prev.type !== 'system' && prev.senderId === msg.senderId &&
      new Date(msg.createdAt) - new Date(prev.createdAt) < 5 * 60e3;
    const groupedNext = next && next.type !== 'system' && next.senderId === msg.senderId &&
      new Date(next.createdAt).toDateString() === day &&
      new Date(next.createdAt) - new Date(msg.createdAt) < 5 * 60e3;
    html += messageHtml(msg, conv, { groupedPrev, groupedNext });
    msg._anim = false;
  });
  box.innerHTML = html;
  renderTypingBubble(true);
  if (scrollBottom) box.scrollTop = box.scrollHeight;
  else if (keepScroll) box.scrollTop = prevTop + (box.scrollHeight - prevHeight) * (prevTop > 60 ? 0 : 1);
  updateScrollFab();
}
function renderTypingBubble(fromRender = false) {
  const conv = activeConv(); if (!conv) return;
  const box = el('messages');
  const existing = $('.typing-row-live', box);
  const users = typingUsers(conv);
  if (!users.length) { if (existing) existing.remove(); return; }
  const signature = users.map((u) => u.id).join(',');
  if (existing && !fromRender && existing.dataset.typers === signature) return;
  const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 240;
  const avatars = conv.type === 'group'
    ? `<span class="typing-avatars">${users.slice(0, 3).map(typingAvatarHtml).join('')}</span>`
    : '';
  const row = document.createElement('div');
  row.className = 'msg-row theirs typing-row-live';
  row.dataset.typers = signature;
  row.setAttribute('aria-label', t('typing'));
  row.innerHTML = `${avatars}<div class="msg-col"><div class="msg theirs typing-bubble"><span class="typing-dots-line"><i></i><i></i><i></i></span></div></div>`;
  if (existing) existing.replaceWith(row); else box.appendChild(row);
  if (nearBottom) box.scrollTop = box.scrollHeight;
}
function updateScrollFab() {
  const box = el('messages');
  const far = box.scrollHeight - box.scrollTop - box.clientHeight > 320;
  el('scroll-fab').hidden = !far;
  const badge = el('fab-badge');
  badge.hidden = !store.newBelow;
  badge.textContent = store.newBelow > 99 ? '99+' : store.newBelow;
}
el('scroll-fab').addEventListener('click', () => {
  store.newBelow = 0;
  el('messages').scrollTo({ top: el('messages').scrollHeight, behavior: 'smooth' });
  updateScrollFab();
});
el('messages').addEventListener('scroll', async () => {
  const box = el('messages');
  if (box.scrollHeight - box.scrollTop - box.clientHeight < 120) store.newBelow = 0;
  updateScrollFab();
  const conv = activeConv();
  if (!conv || box.scrollTop > 90 || store.loadingOlder || !store.hasMore.get(conv.id)) return;
  const list = store.messages.get(conv.id) || [];
  if (!list.length) return;
  store.loadingOlder = true; renderMessages({ keepScroll: true });
  const prevHeight = box.scrollHeight, prevTop = box.scrollTop;
  try {
    const cursor = store.cursors.get(conv.id);
    const qs = cursor ? `limit=40&cursor=${encodeURIComponent(cursor)}`
      : `limit=40&before=${encodeURIComponent(list[0].createdAt)}`;
    const data = await api(`/api/conversations/${conv.id}/messages?${qs}`);
    const older = (data.messages || []).map(normalizeMsg)
      .filter((m) => !list.some((x) => x.id === m.id));
    store.messages.set(conv.id, [...older, ...list]);
    store.cursors.set(conv.id, data.nextCursor || null);
    store.hasMore.set(conv.id, (data.messages || []).length >= 40);
  } catch { store.hasMore.set(conv.id, false); }
  store.loadingOlder = false;
  renderMessages();
  box.scrollTop = prevTop + (box.scrollHeight - prevHeight);
});

/* ------------------------------------------------------------- message actions */
const QUICK_REACTIONS = ['❤️', '😂', '😮', '😢', '🙏', '👍'];
const findMsg = (id) => { const list = store.messages.get(store.activeId) || [];
  return list.find((m) => m.id === id) || null; };
async function toggleReaction(msg, emoji) {
  const prev = JSON.parse(JSON.stringify(msg.reactions || []));
  const existing = (msg.reactions || []).find((r) => r.emoji === emoji);
  const mineAlready = existing && existing.userIds && existing.userIds.includes(store.me.id);
  msg.reactions = (msg.reactions || []).map((r) => ({ ...r, userIds: [...(r.userIds || [])] }));
  if (mineAlready) {
    const r = msg.reactions.find((x) => x.emoji === emoji);
    r.userIds = r.userIds.filter((id) => id !== store.me.id); r.count = r.userIds.length;
    msg.reactions = msg.reactions.filter((r) => r.count > 0);
  } else if (existing) {
    const r = msg.reactions.find((x) => x.emoji === emoji);
    r.userIds.push(store.me.id); r.count = r.userIds.length;
  } else msg.reactions.push({ emoji, count: 1, userIds: [store.me.id] });
  renderMessages({ keepScroll: true });
  try {
    const d = await api(`/api/messages/${msg.id}/reactions`, { method: 'POST', body: { emoji } });
    if (d && d.message) { upsertMessage(d.message); renderMessages({ keepScroll: true }); }
  } catch (err) { msg.reactions = prev; renderMessages({ keepScroll: true }); toast(err.message, 'x'); }
}
function startReply(msg) {
  cancelReplyEdit();
  store.replyTo = msg;
  const conv = activeConv();
  const sender = memberOf(conv, msg.senderId);
  el('banner-title').textContent = t('replyingTo', { name: msg.senderId === store.me.id ? t('you') : (sender ? sender.displayName : '') });
  el('banner-preview').textContent = msgPreviewText(msg);
  el('composer-banner').hidden = false;
  el('message-input').focus();
}
function startEdit(msg) {
  if (Date.now() - new Date(msg.createdAt).getTime() > 15 * 60e3) return toast(t('editWindow'), 'clock');
  cancelReplyEdit();
  store.editing = msg;
  el('banner-title').textContent = t('editingMessage');
  el('banner-preview').textContent = msg.text;
  el('composer-banner').hidden = false;
  const input = el('message-input');
  input.value = msg.text; autoGrow(); updateSendBtn(); input.focus();
  input.setSelectionRange(input.value.length, input.value.length);
}
function cancelReplyEdit() {
  if (store.editing) { el('message-input').value = drafts()[store.activeId] || ''; autoGrow(); }
  store.replyTo = null; store.editing = null;
  el('composer-banner').hidden = true; updateSendBtn();
}
el('banner-cancel').addEventListener('click', cancelReplyEdit);
async function togglePin(msg) {
  const next = !msg.pinned;
  patchMessage(msg.conversationId, msg.id, { pinned: next });
  renderMessages({ keepScroll: true });
  try { const d = await api(`/api/messages/${msg.id}/pin`, { method: 'POST', body: { pinned: next } });
    if (d && d.message) upsertMessage(d.message);
    toast(next ? t('pinnedToast') : t('unpinnedToast'), 'pin'); loadPinned(); }
  catch (err) { patchMessage(msg.conversationId, msg.id, { pinned: !next });
    renderMessages({ keepScroll: true }); toast(err.message, 'x'); }
  renderMessages({ keepScroll: true });
}
async function toggleStar(msg) {
  const next = !msg.starred;
  patchMessage(msg.conversationId, msg.id, { starred: next });
  renderMessages({ keepScroll: true });
  try { const d = await api(`/api/messages/${msg.id}/star`, { method: 'POST', body: { starred: next } });
    if (d && d.message) upsertMessage(d.message);
    store.starred = null;
    toast(next ? t('starredToast') : t('unstarredToast'), 'star'); }
  catch (err) { patchMessage(msg.conversationId, msg.id, { starred: !next }); toast(err.message, 'x'); }
  renderMessages({ keepScroll: true });
}
function forwardDialog(msg) {
  openModal(t('forwardTo'), (body) => {
    const search = document.createElement('input');
    search.placeholder = t('searchPh'); search.className = 'form-input';
    search.style.cssText = 'background:var(--surface-2);border:1.5px solid var(--line);border-radius:12px;padding:11px 13px;width:100%';
    const wrap = document.createElement('div'); wrap.style.display = 'grid'; wrap.style.gap = '2px';
    const draw = (q = '') => {
      wrap.innerHTML = '';
      store.conversations.filter((c) => c.title.toLowerCase().includes(q.toLowerCase()))
        .forEach((conv) => {
          const row = document.createElement('button'); row.type = 'button'; row.className = 'person';
          row.innerHTML = `${avatarHtml(conv.avatarUrl, conv.title)}<span class="who"><b>${esc(conv.title)}</b><small>${conv.type === 'group' ? esc(t('members', { n: conv.members.length })) : esc('@' + ((otherMember(conv) || {}).username || ''))}</small></span>${icon('forward')}`;
          row.onclick = async () => {
            closeModal();
            try { await api(`/api/messages/${msg.id}/forward`, { method: 'POST', body: { conversationId: conv.id } });
              toast(t('forwardedToast'), 'forward'); refreshConversations(); }
            catch (err) { toast(err.message, 'x'); }
          };
          wrap.appendChild(row);
        });
    };
    search.addEventListener('input', () => draw(search.value));
    body.append(search, wrap); draw();
  });
}
function deleteDialog(msg) {
  const mine = msg.senderId === store.me.id;
  const actions = [];
  if (mine) actions.push({ label: t('deleteForEveryone'), kind: 'danger', action: () => doDelete(msg, 'everyone') });
  actions.push({ label: t('deleteForMe'), kind: mine ? 'ghost' : 'danger', action: () => doDelete(msg, 'me') });
  actions.push({ label: t('cancel') });
  confirmDialog({ title: t('delete'), text: t('deleteMsgText'), actions });
}
async function doDelete(msg, scope) {
  const list = store.messages.get(msg.conversationId) || [];
  const idx = list.findIndex((m) => m.id === msg.id);
  if (scope === 'me' && idx >= 0) list.splice(idx, 1);
  else if (idx >= 0) { list[idx].deleted = true; list[idx].text = ''; list[idx].media = null; list[idx].reactions = []; }
  renderMessages({ keepScroll: true });
  try { await api(`/api/messages/${msg.id}?scope=${scope}`, { method: 'DELETE' }); refreshConversations(); loadPinned(); }
  catch (err) { toast(err.message, 'x'); refreshConversations();
    if (store.activeId === msg.conversationId) { store.messages.delete(msg.conversationId); openConversation(msg.conversationId, { focus: false }); } }
}
function messageMenu(msg, x, y) {
  if (msg.deleted) return;
  const mine = msg.senderId === store.me.id;
  const myReactions = (msg.reactions || []).filter((r) => r.userIds && r.userIds.includes(store.me.id)).map((r) => r.emoji);
  const items = [
    { label: t('reply'), icon: 'reply', action: () => startReply(msg) },
    { label: t('forward'), icon: 'forward', action: () => forwardDialog(msg) },
    { label: msg.pinned ? t('unpin') : t('pin'), icon: 'pin', action: () => togglePin(msg) },
    { label: msg.starred ? t('unstar') : t('star'), icon: 'star', action: () => toggleStar(msg) },
  ];
  if (msg.type === 'text' && msg.text) items.push({ label: t('copy'), icon: 'copy', action: async () => {
    try { await navigator.clipboard.writeText(msg.text); toast(t('copied'), 'copy'); } catch { toast(msg.text, 'copy'); } } });
  if (mine && msg.type === 'text') items.push({ label: t('edit'), icon: 'edit', action: () => startEdit(msg) });
  items.push({ sep: true }, { label: t('delete'), icon: 'trash', danger: true, action: () => deleteDialog(msg) });
  openMenu(x, y, items, { react: { emojis: QUICK_REACTIONS, picked: myReactions,
    onPick: (emoji) => toggleReaction(msg, emoji) } });
}
/* message list delegation: clicks, context menu, long-press */
let longPressTimer = null;
el('messages').addEventListener('click', (e) => {
  const quote = e.target.closest('[data-quote]');
  if (quote) { jumpToMessage(store.activeId, quote.dataset.quote); return; }
  const img = e.target.closest('img.attachment');
  if (img) { openLightbox(img.dataset.full, img.dataset.cap); return; }
  const play = e.target.closest('[data-play]');
  if (play) { toggleVoice(findMsg(play.dataset.play)); return; }
  const speed = e.target.closest('[data-speed]');
  if (speed) { cycleSpeed(speed.dataset.speed); return; }
  const wave = e.target.closest('[data-wave]');
  if (wave) { seekVoice(findMsg(wave.dataset.wave), e, wave); return; }
  const pill = e.target.closest('[data-react]');
  if (pill) { const m = findMsg(pill.dataset.msg); if (m) toggleReaction(m, pill.dataset.react); return; }
  const quick = e.target.closest('[data-quick]');
  if (quick) { const m = findMsg(quick.dataset.msg); if (m) toggleReaction(m, quick.dataset.quick); return; }
  const qr = e.target.closest('[data-quick-reply]');
  if (qr) { const m = findMsg(qr.dataset.quickReply); if (m) startReply(m); return; }
  const qm = e.target.closest('[data-quick-menu]');
  if (qm) { const m = findMsg(qm.dataset.quickMenu); const r = qm.getBoundingClientRect();
    if (m) messageMenu(m, r.left - 180, r.bottom + 6); return; }
  const retry = e.target.closest('[data-retry]');
  if (retry) { const m = findMsg(retry.dataset.retry); if (m) retrySend(m); }
});
el('messages').addEventListener('contextmenu', (e) => {
  const row = e.target.closest('[data-msg-id]'); if (!row) return;
  const m = findMsg(row.dataset.msgId); if (!m || m.deleted) return;
  e.preventDefault(); messageMenu(m, e.clientX, e.clientY);
});
el('messages').addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch') return;
  const row = e.target.closest('[data-msg-id]'); if (!row) return;
  longPressTimer = setTimeout(() => { const m = findMsg(row.dataset.msgId);
    if (m && !m.deleted) { navigator.vibrate && navigator.vibrate(12); messageMenu(m, e.clientX - 110, e.clientY - 40); } }, 480);
});
['pointerup', 'pointermove', 'pointercancel'].forEach((ev) =>
  el('messages').addEventListener(ev, () => clearTimeout(longPressTimer)));

/* ------------------------------------------------------------- voice player */
const voiceState = { id: null, audio: new Audio(), rate: 1 };
voiceState.audio.preload = 'metadata';
function paintVoice() {
  const a = voiceState.audio;
  if (!voiceState.id) return;
  const wave = $(`[data-wave="${CSS.escape(voiceState.id)}"]`);
  const time = $(`[data-vtime="${CSS.escape(voiceState.id)}"]`);
  const playBtn = $(`[data-play="${CSS.escape(voiceState.id)}"]`);
  if (wave && a.duration) {
    const ratio = a.currentTime / a.duration;
    [...wave.children].forEach((bar, i) => bar.classList.toggle('played', i / wave.children.length <= ratio));
  }
  if (time) time.textContent = fmtDur(a.paused && a.currentTime === 0 && a.duration ? a.duration : a.currentTime);
  if (playBtn) playBtn.innerHTML = icon(a.paused ? 'play' : 'pause');
}
voiceState.audio.addEventListener('timeupdate', paintVoice);
voiceState.audio.addEventListener('ended', () => { voiceState.audio.currentTime = 0; paintVoice(); });
function toggleVoice(msg) {
  if (!msg || !msg.media) return;
  const a = voiceState.audio;
  if (voiceState.id === msg.id) { a.paused ? a.play() : a.pause(); paintVoice(); return; }
  voiceState.id = msg.id; voiceState.rate = 1;
  a.src = mediaUrl(msg.media.url); a.playbackRate = 1;
  a.play().catch(() => toast(t('voiceUnsupported'), 'x'));
  renderMessages({ keepScroll: true });
  a.onloadedmetadata = paintVoice;
}
function cycleSpeed(id) {
  if (voiceState.id !== id) { const m = findMsg(id); if (m) toggleVoice(m); return; }
  voiceState.rate = voiceState.rate === 1 ? 1.5 : voiceState.rate === 1.5 ? 2 : 1;
  voiceState.audio.playbackRate = voiceState.rate;
  const btn = $(`[data-speed="${CSS.escape(id)}"]`);
  if (btn) btn.textContent = voiceState.rate + '×';
}
function seekVoice(msg, e, wave) {
  if (!msg) return;
  if (voiceState.id !== msg.id) { toggleVoice(msg); return; }
  const r = wave.getBoundingClientRect();
  let ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  if (document.dir === 'rtl') ratio = 1 - ratio;
  if (voiceState.audio.duration) { voiceState.audio.currentTime = ratio * voiceState.audio.duration; paintVoice(); }
}

/* ------------------------------------------------------------- lightbox */
function openLightbox(src, caption = '') {
  const lb = document.createElement('div');
  lb.className = 'lightbox'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-label', t('photo'));
  lb.innerHTML = `<div class="lightbox-bar">
      <a class="icon-btn" href="${esc(src)}" download target="_blank" rel="noopener" title="${esc(t('download'))}" aria-label="${esc(t('download'))}">${icon('download')}</a>
      <button class="icon-btn" type="button" data-lb-close title="${esc(t('close'))}" aria-label="${esc(t('close'))}">${icon('x')}</button></div>
    <img src="${esc(src)}" alt="${esc(t('photo'))}" />
    ${caption ? `<div class="lightbox-cap">${esc(caption)}</div>` : ''}`;
  const img = lb.querySelector('img');
  img.addEventListener('click', (e) => { e.stopPropagation(); img.classList.toggle('zoomed'); });
  const close = () => { lb.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  lb.addEventListener('click', (e) => { if (e.target === lb || e.target.closest('[data-lb-close]')) close(); });
  document.addEventListener('keydown', onKey);
  el('lightbox-root').appendChild(lb);
}

/* ------------------------------------------------------------- in-chat search */
function toggleChatSearch(force) {
  const bar = el('chat-search');
  const show = force !== undefined ? force : bar.hidden;
  bar.hidden = !show;
  if (show) el('chat-search-input').focus(); else closeChatSearch();
}
function closeChatSearch() {
  el('chat-search').hidden = true;
  el('chat-search-input').value = '';
  el('chat-search-count').textContent = '';
  store.chatSearch = { results: [], idx: -1, q: '' };
}
el('chat-search-toggle').addEventListener('click', () => toggleChatSearch());
el('chat-search-close').addEventListener('click', () => toggleChatSearch(false));
const runChatSearch = debounce(async () => {
  const q = el('chat-search-input').value.trim();
  store.chatSearch.q = q;
  if (q.length < 2 || !store.activeId) { store.chatSearch.results = []; store.chatSearch.idx = -1;
    el('chat-search-count').textContent = q ? t('noMatches') : ''; return; }
  try {
    const d = await api(`/api/conversations/${store.activeId}/search?q=${encodeURIComponent(q)}`);
    store.chatSearch.results = (d.messages || []).map(normalizeMsg);
    store.chatSearch.idx = store.chatSearch.results.length - 1;
    showChatSearchHit();
  } catch (err) { toast(err.message, 'x'); }
}, 260);
el('chat-search-input').addEventListener('input', runChatSearch);
function showChatSearchHit() {
  const { results, idx } = store.chatSearch;
  el('chat-search-count').textContent = results.length
    ? t('resultsCount', { i: idx + 1, n: results.length }) : t('noMatches');
  if (!results.length) return;
  const m = results[idx];
  const node = $(`[data-msg-id="${CSS.escape(m.id)}"]`, el('messages'));
  if (node) {
    node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const bubble = node.querySelector('.msg');
    bubble.classList.remove('flash'); void bubble.offsetWidth; bubble.classList.add('flash');
    const body = bubble.querySelector('.body');
    if (body && m.text) body.innerHTML = highlight(m.text, store.chatSearch.q);
  } else toast(msgPreviewText(m), 'search');
}
el('chat-search-prev').addEventListener('click', () => { const s = store.chatSearch;
  if (s.results.length) { s.idx = (s.idx - 1 + s.results.length) % s.results.length; showChatSearchHit(); } });
el('chat-search-next').addEventListener('click', () => { const s = store.chatSearch;
  if (s.results.length) { s.idx = (s.idx + 1) % s.results.length; showChatSearchHit(); } });
el('chat-search-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); el(e.shiftKey ? 'chat-search-prev' : 'chat-search-next').click(); }
});

/* ------------------------------------------------------------- composer */
const input = el('message-input');
function autoGrow() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 150) + 'px'; }
function updateSendBtn() {
  const canSend = !!input.value.trim() || !!store.attachFile || !!store.editing;
  el('send').classList.toggle('can-send', canSend);
  el('send').setAttribute('aria-label', canSend ? t('send') : t('recordVoice'));
  el('send').title = canSend ? t('send') : t('recordVoice');
}
function saveDraftOfActive() {
  if (store.activeId && !store.editing) setDraft(store.activeId, input.value);
}
function restoreDraft() {
  input.value = drafts()[store.activeId] || '';
  autoGrow();
}
let typingSentAt = 0, typingStopTimer = null;
input.addEventListener('input', () => {
  autoGrow(); updateSendBtn();
  if (store.activeId && !store.editing) {
    const had = !!drafts()[store.activeId];
    setDraft(store.activeId, input.value);
    if (had !== !!input.value) renderPanel();
  }
  if (!store.activeId || !store.socket) return;
  const now = Date.now();
  if (now - typingSentAt > 1400) {
    typingSentAt = now;
    store.socket.emit('typing', { conversationId: store.activeId, isTyping: true });
  }
  clearTimeout(typingStopTimer);
  typingStopTimer = setTimeout(() => store.socket &&
    store.socket.emit('typing', { conversationId: store.activeId, isTyping: false }), 2600);
});
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); el('composer').requestSubmit(); }
  if (e.key === 'Escape' && (store.replyTo || store.editing)) cancelReplyEdit();
});
function optimisticMsg(fields) {
  const msg = normalizeMsg({ id: 'tmp-' + uid(), clientId: uid(), conversationId: store.activeId,
    senderId: store.me.id, createdAt: new Date().toISOString(), ...fields });
  msg._anim = true;
  if (!store.messages.has(store.activeId)) store.messages.set(store.activeId, []);
  store.messages.get(store.activeId).push(msg);
  bumpConversation(msg); renderMessages({ scrollBottom: true }); renderPanel();
  return msg;
}
async function deliverMessage(temp, body) {
  try {
    const data = await api('/api/messages', { method: 'POST', body: { ...body, clientId: temp.clientId } });
    if (data && data.message) upsertMessage(data.message);
    else { /* socket echo will reconcile via clientId; clear temp state after a grace period */
      setTimeout(() => { const m = findMsg(temp.id);
        if (m && String(m.id).startsWith('tmp-')) { m.id = 'sent-' + temp.clientId; renderMessages({ keepScroll: true }); } }, 4000);
    }
    renderMessages({ keepScroll: true }); refreshConversations();
  } catch (err) {
    temp._failed = true; temp._body = body;
    renderMessages({ keepScroll: true }); toast(t('sendFailed'), 'x');
  }
}
function retrySend(msg) {
  msg._failed = false; renderMessages({ keepScroll: true });
  if (msg._body) deliverMessage(msg, msg._body);
}
el('composer').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!store.activeId) return;
  const text = input.value.trim();
  if (store.socket) store.socket.emit('typing', { conversationId: store.activeId, isTyping: false });
  if (store.editing) {
    const target = store.editing;
    if (!text) return;
    cancelReplyEdit(); input.value = ''; autoGrow(); updateSendBtn();
    const prevText = target.text;
    patchMessage(target.conversationId, target.id, { text, editedAt: new Date().toISOString() });
    renderMessages({ keepScroll: true });
    try { const d = await api(`/api/messages/${target.id}`, { method: 'PATCH', body: { text } });
      if (d && d.message) upsertMessage(d.message); }
    catch (err) { patchMessage(target.conversationId, target.id, { text: prevText }); toast(err.message, 'x'); }
    renderMessages({ keepScroll: true });
    return;
  }
  if (store.attachFile) { sendAttachment(text); return; }
  if (!text) { startRecording(); return; }
  const replyTo = store.replyTo;
  input.value = ''; setDraft(store.activeId, ''); autoGrow(); updateSendBtn(); cancelReplyEdit();
  const temp = optimisticMsg({ type: 'text', text,
    replyTo: replyTo ? replyTo.id : null,
    replyToMessage: replyTo ? { id: replyTo.id, senderId: replyTo.senderId, type: replyTo.type, text: replyTo.text, deleted: replyTo.deleted } : null });
  deliverMessage(temp, { conversationId: store.activeId, type: 'text', text,
    ...(replyTo ? { replyTo: replyTo.id } : {}) });
  input.focus();
});

/* attach image with preview + caption + upload progress */
el('attach').addEventListener('click', () => el('file-input').click());
el('file-input').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  store.attachFile = file;
  el('attach-img').src = URL.createObjectURL(file);
  el('attach-name').textContent = file.name;
  el('attach-preview').hidden = false;
  updateSendBtn(); input.focus();
});
function clearAttach() {
  store.attachFile = null;
  el('attach-preview').hidden = true;
  updateSendBtn();
}
el('attach-remove').addEventListener('click', clearAttach);
async function sendAttachment(caption) {
  const file = store.attachFile;
  const replyTo = store.replyTo;
  clearAttach(); cancelReplyEdit();
  input.value = ''; setDraft(store.activeId, ''); autoGrow(); updateSendBtn();
  const localUrl = URL.createObjectURL(file);
  const temp = optimisticMsg({ type: 'image', text: caption,
    media: { url: localUrl, mime: file.type, size: file.size }, _uploading: 0,
    replyTo: replyTo ? replyTo.id : null,
    replyToMessage: replyTo ? { id: replyTo.id, senderId: replyTo.senderId, type: replyTo.type, text: replyTo.text, deleted: replyTo.deleted } : null });
  try {
    const media = await uploadMedia(file, (pct) => {
      temp._uploading = pct;
      const ring = $(`[data-msg-id="${CSS.escape(temp.id)}"] .upload-ring`);
      if (ring) { ring.style.setProperty('--p', pct); ring.querySelector('span').textContent = pct + '%'; }
    });
    temp._uploading = null;
    await deliverMessage(temp, { conversationId: store.activeId, type: 'image', text: caption,
      mediaId: media.id, mediaMime: media.mime, mediaSize: media.size, mediaName: file.name,
      ...(replyTo ? { replyTo: replyTo.id } : {}) });
  } catch (err) { temp._uploading = null; temp._failed = true; renderMessages({ keepScroll: true }); toast(err.message, 'x'); }
}

/* emoji picker */
const EMOJI_CATS = [
  ['😀', '😀 😁 😂 🤣 😊 😍 😘 😎 🤩 🥳 😏 😌 😴 🤔 🤨 😐 🙄 😬 🤐 😷 🤒 🤕 🥵 🥶 😱 😭 😤 😡 🤯 🥺 😇 🤠 🥸 🤡 👻 💀 👽 🤖 🎃'],
  ['👍', '👍 👎 👏 🙌 🙏 🤝 💪 ✌️ 🤞 🤟 👌 🤌 👋 🤙 👈 👉 👆 👇 ✋ 🖖 👊 ✊ 🫶 💅 🧠 👀 👂 👃 👄'],
  ['❤️', '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 ☮️ ✝️ ☪️ 🕉️ ☸️ ✡️ 🔯 🪯 ☯️ ☦️ 🛐'],
  ['🐶', '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐔 🐧 🐦 🦆 🦅 🦉 🦇 🐺 🐗 🐴 🦄 🐝 🐛 🦋 🐌 🐞 🐜 🕷️ 🦂 🐢 🐍 🦎 🐙 🦑 🦐 🦀 🐡 🐠 🐟 🐬 🐳 🐋 🦈 🐊 🐅 🐆 🦓 🦍 🐘 🦛 🦏 🐪 🐫 🦒 🦘 🐃 🐂 🐄 🐎 🐖 🐏 🐑 🦙 🐐 🦌 🐕 🐩 🐈 🐓 🦃 🦚 🦜 🦢 🦩 🕊️ 🐇 🦝 🦨 🦡 🦦 🦥 🐁 🐀 🐿️ 🦔'],
  ['🍎', '🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍈 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🍆 🥑 🥦 🥬 🥒 🌶️ 🫑 🌽 🥕 🫒 🧄 🧅 🥔 🍠 🥐 🥯 🍞 🥖 🥨 🧀 🥚 🍳 🧈 🥞 🧇 🥓 🥩 🍗 🍖 🦴 🌭 🍔 🍟 🍕 🫓 🥪 🥙 🧆 🌮 🌯 🫔 🥗 🥘 🫕 🥫 🍝 🍜 🍲 🍛 🍣 🍱 🥟 🦪 🍤 🍙 🍚 🍘 🍥 🥠 🥮 🍢 🍡 🍧 🍨 🍦 🥧 🧁 🍰 🎂 🍮 🍭 🍬 🍫 🍿 🍩 🍪 🌰 🥜 🍯 🥛 🍼 🫖 ☕ 🍵 🧃 🥤 🧋 🍶 🍺 🍻 🥂 🍷 🥃 🍸 🍹 🧉 🍾'],
  ['⚽', '⚽ 🏀 🏈 ⚾ 🥎 🎾 🏐 🏉 🥏 🎱 🪀 🏓 🏸 🏒 🏑 🥍 🏏 🪃 🥅 ⛳ 🪁 🏹 🎣 🤿 🥊 🥋 🎽 🛹 🛼 🛷 ⛸️ 🥌 🎿 ⛷️ 🏂 🪂 🏋️ 🤼 🤸 ⛹️ 🤺 🤾 🏌️ 🏇 🧘 🏄 🏊 🤽 🚣 🧗 🚵 🚴 🏆 🥇 🥈 🥉 🏅 🎖️ 🏵️ 🎗️ 🎫 🎟️ 🎪 🤹 🎭 🩰 🎨 🎬 🎤 🎧 🎼 🎹 🥁 🪘 🎷 🎺 🪗 🎸 🪕 🎻 🎲 ♟️ 🎯 🎳 🎮 🎰 🧩'],
  ['🚗', '🚗 🚕 🚙 🚌 🚎 🏎️ 🚓 🚑 🚒 🚐 🛻 🚚 🚛 🚜 🦽 🦼 🛴 🚲 🛵 🏍️ 🛺 🚨 🚔 🚍 🚘 🚖 🚡 🚠 🚟 🚃 🚋 🚞 🚝 🚄 🚅 🚈 🚂 🚆 🚇 🚊 🚉 ✈️ 🛫 🛬 🛩️ 💺 🛰️ 🚀 🛸 🚁 🛶 ⛵ 🚤 🛥️ 🛳️ ⛴️ 🚢 ⚓ 🪝 ⛽ 🚧 🚦 🚥 🗺️ 🗿 🗽 🗼 🏰 🏯 🏟️ 🎡 🎢 🎠 ⛲ ⛱️ 🏖️ 🏝️ 🏜️ 🌋 ⛰️ 🏔️ 🗻 🏕️ ⛺ 🏠 🏡 🏘️ 🏚️ 🏗️ 🏭 🏢 🏬 🏣 🏤 🏥 🏦 🏨 🏪 🏫 🏩 💒 🏛️ ⛪ 🕌 🕍 🛕 🕋 ⛩️'],
  ['💡', '⌚ 📱 📲 💻 ⌨️ 🖥️ 🖨️ 🖱️ 🖲️ 🕹️ 🗜️ 💽 💾 💿 📀 📼 📷 📸 📹 🎥 📽️ 🎞️ 📞 ☎️ 📟 📠 📺 📻 🎙️ 🎚️ 🎛️ 🧭 ⏱️ ⏲️ ⏰ 🕰️ ⌛ ⏳ 📡 🔋 🪫 🔌 💡 🔦 🕯️ 🪔 🧯 🛢️ 💸 💵 💴 💶 💷 🪙 💰 💳 💎 ⚖️ 🪜 🧰 🔧 🔨 ⚒️ 🛠️ ⛏️ 🪚 🔩 ⚙️ 🪤 🧱 ⛓️ 🧲 🔫 💣 🧨 🪓 🔪 🗡️ ⚔️ 🛡️ 🚬 ⚰️ 🪦 ⚱️ 🏺 🔮 📿 🧿 💈 ⚗️ 🔭 🔬 🕳️ 🩹 🩺 💊 💉 🩸 🧬 🦠 🧫 🧪 🌡️ 🧹 🪠 🧺 🧻 🚽 🚰 🚿 🛁 🛀 🧼 🪥 🪒 🧽 🪣 🧴 🛎️ 🔑 🗝️ 🚪 🪑 🛋️ 🛏️ 🛌 🧸 🪆 🖼️ 🪞 🪟 🛍️ 🛒 🎁 🎈 🎏 🎀 🪄 🪅 🎊 🎉 🎎 🏮 🎐 🧧 ✉️ 📩 📨 📧 💌 📥 📤 📦 🏷️ 🪧 📪 📫 📬 📭 📮 📯 📜 📃 📄 📑 🧾 📊 📈 📉 🗒️ 🗓️ 📆 📅 🗑️ 📇 🗃️ 🗳️ 🗄️ 📋 📁 📂 🗂️ 🗞️ 📰 📓 📔 📒 📕 📗 📘 📙 📚 📖 🔖 🧷 🔗 📎 🖇️ 📐 📏 🧮 📌 📍 ✂️ 🖊️ 🖋️ ✒️ 🖌️ 🖍️ 📝 ✏️ 🔍 🔎 🔏 🔐 🔒 🔓'],
];
let emojiCat = 0;
function renderEmojiPicker() {
  const picker = el('emoji-picker');
  const recent = JSON.parse(localStorage.getItem('sendit.recentEmoji') || '[]');
  const cats = EMOJI_CATS.map(([ico], i) =>
    `<button type="button" class="emoji-cat${i === emojiCat ? ' active' : ''}" data-cat="${i}" aria-label="Category ${i + 1}">${ico}</button>`).join('');
  const recentHtml = recent.length && emojiCat === 0
    ? `<div class="emoji-section-label">${esc(t('recent'))}</div><div class="emoji-grid">${recent.map((e) => `<button type="button" data-emoji="${e}">${e}</button>`).join('')}</div>` : '';
  picker.innerHTML = `<div class="emoji-cats">${cats}</div>${recentHtml}
    <div class="emoji-grid">${EMOJI_CATS[emojiCat][1].split(' ').map((e) => `<button type="button" data-emoji="${e}">${e}</button>`).join('')}</div>`;
}
el('emoji-btn').addEventListener('click', (e) => {
  e.stopPropagation();
  const picker = el('emoji-picker');
  picker.hidden = !picker.hidden;
  if (!picker.hidden) renderEmojiPicker();
});
el('emoji-picker').addEventListener('click', (e) => {
  const cat = e.target.closest('[data-cat]');
  if (cat) { emojiCat = Number(cat.dataset.cat); renderEmojiPicker(); return; }
  const btn = e.target.closest('[data-emoji]');
  if (!btn) return;
  const emoji = btn.dataset.emoji;
  const start = input.selectionStart ?? input.value.length;
  input.value = input.value.slice(0, start) + emoji + input.value.slice(input.selectionEnd ?? start);
  input.focus(); input.setSelectionRange(start + emoji.length, start + emoji.length);
  input.dispatchEvent(new Event('input'));
  const recent = [emoji, ...JSON.parse(localStorage.getItem('sendit.recentEmoji') || '[]').filter((x) => x !== emoji)].slice(0, 16);
  localStorage.setItem('sendit.recentEmoji', JSON.stringify(recent));
});
document.addEventListener('pointerdown', (e) => {
  const picker = el('emoji-picker');
  if (!picker.hidden && !picker.contains(e.target) && !e.target.closest('#emoji-btn')) picker.hidden = true;
});

/* voice recording */
let recorder = null, recChunks = [], recStart = 0, recTimer = null, recCancelled = false;
async function startRecording() {
  if (!store.activeId) return;
  if (recorder && recorder.state === 'recording') return;
  if (!navigator.mediaDevices || !window.MediaRecorder) return toast(t('voiceUnsupported'), 'mic');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus'
      : MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
    recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    recChunks = []; recCancelled = false;
    recorder.ondataavailable = (ev) => { if (ev.data.size) recChunks.push(ev.data); };
    recorder.onstop = async () => {
      stream.getTracks().forEach((tr) => tr.stop());
      clearInterval(recTimer);
      el('recording-bar').hidden = true;
      el('composer').hidden = false;
      const durationMs = Date.now() - recStart;
      const blob = new Blob(recChunks, { type: recorder.mimeType || 'audio/webm' });
      if (recCancelled || blob.size < 900 || durationMs < 500) return;
      const replyTo = store.replyTo; cancelReplyEdit();
      const ext = (recorder.mimeType || '').includes('mp4') ? 'm4a' : 'webm';
      const temp = optimisticMsg({ type: 'voice',
        media: { url: URL.createObjectURL(blob), mime: blob.type, size: blob.size, durationMs },
        replyTo: replyTo ? replyTo.id : null,
        replyToMessage: replyTo ? { id: replyTo.id, senderId: replyTo.senderId, type: replyTo.type, text: replyTo.text, deleted: replyTo.deleted } : null });
      try {
        const media = await uploadMedia(new File([blob], `voice-note.${ext}`, { type: blob.type }));
        await deliverMessage(temp, { conversationId: store.activeId, type: 'voice', mediaId: media.id,
          mediaMime: media.mime, mediaSize: media.size, mediaDuration: durationMs,
          ...(replyTo ? { replyTo: replyTo.id } : {}) });
      } catch (err) { temp._failed = true; renderMessages({ keepScroll: true }); toast(err.message, 'x'); }
    };
    recorder.start(200);
    recStart = Date.now();
    el('rec-wave').innerHTML = Array.from({ length: 36 }, (_, i) =>
      `<i style="animation-delay:${(i % 9) * 0.09}s"></i>`).join('');
    el('rec-time').textContent = '0:00';
    el('composer').hidden = true;
    el('recording-bar').hidden = false;
    recTimer = setInterval(() => {
      el('rec-time').textContent = fmtDur((Date.now() - recStart) / 1000);
      if (Date.now() - recStart > 5 * 60e3) recorder.stop();
    }, 250);
  } catch { toast(t('micDenied'), 'mic'); }
}
el('rec-cancel').addEventListener('click', () => { recCancelled = true; recorder && recorder.stop(); });
el('rec-stop').innerHTML = icon('send');
el('rec-stop').addEventListener('click', () => recorder && recorder.stop());

/* ------------------------------------------------------------- new chat / group */
function openNewChat(mode = 'direct') {
  openModal(mode === 'group' ? t('newGroup') : t('newMessage'), (body) => {
    body.innerHTML = `
      <p class="confirm-text">${esc(t('directHint'))}</p>
      <div class="form"><input id="people-search" placeholder="${esc(t('searchPeoplePh'))}" autocomplete="off" /></div>
      <div id="group-chips" class="chip-row"></div>
      <div id="people-results" style="display:grid;gap:2px"></div>
      <div class="form" id="group-form" ${mode === 'group' ? '' : 'hidden'}>
        <label class="field"><span>${esc(t('groupName'))}</span>
        <input id="group-title" placeholder="${esc(t('groupNamePh'))}" maxlength="60" /></label>
        <button class="primary" id="create-group" type="button">${esc(t('createGroup'))}</button>
      </div>`;
    const chosen = new Map();
    const results = el('people-results'), chips = el('group-chips');
    const renderChips = () => {
      chips.innerHTML = '';
      for (const [id, u] of chosen) {
        const chip = document.createElement('span'); chip.className = 'sel-chip';
        chip.innerHTML = `${avatarHtml(u.avatarUrl, u.displayName)}${esc(u.displayName)}<button type="button" aria-label="${esc(t('cancel'))}">${icon('x')}</button>`;
        chip.querySelector('button').onclick = () => { chosen.delete(id); renderChips(); draw(lastUsers); };
        chips.appendChild(chip);
      }
      if (chosen.size) el('group-form').hidden = false;
    };
    let lastUsers = [];
    const draw = (users) => {
      lastUsers = users; results.innerHTML = '';
      if (!users.length) { results.innerHTML = `<p class="confirm-text">${esc(t('noPeople'))}</p>`; return; }
      for (const u of users) {
        const row = document.createElement('button'); row.type = 'button';
        row.className = 'person' + (chosen.has(u.id) ? ' selected' : '');
        row.innerHTML = `${avatarHtml(u.avatarUrl, u.displayName)}
          <span class="who"><b>${esc(u.displayName)}</b><small>@${esc(u.username)}${u.bio ? ' · ' + esc(u.bio) : ''}</small></span>
          <span class="check">${icon('check')}</span>`;
        row.onclick = async () => {
          if (chosen.has(u.id)) { chosen.delete(u.id); renderChips(); draw(lastUsers); return; }
          if (mode === 'direct' && chosen.size === 0) {
            try {
              const d = await api('/api/conversations/direct', { method: 'POST', body: { userId: u.id } });
              closeModal(); await refreshConversations(); openConversation(d.conversation.id);
            } catch (err) { toast(err.message, 'x'); }
            return;
          }
          chosen.set(u.id, u); renderChips(); draw(lastUsers);
        };
        row.addEventListener('contextmenu', (e) => { e.preventDefault();
          chosen.has(u.id) ? chosen.delete(u.id) : chosen.set(u.id, u); renderChips(); draw(lastUsers); });
        results.appendChild(row);
      }
    };
    const search = debounce(async (q) => {
      if (q.length < 1) { results.innerHTML = ''; return; }
      try { const d = await api(`/api/users/search?q=${encodeURIComponent(q)}`); draw(d.users || []); }
      catch (err) { toast(err.message, 'x'); }
    }, 220);
    el('people-search').addEventListener('input', (e) => search(e.target.value.trim()));
    el('create-group').addEventListener('click', async () => {
      if (!chosen.size) return toast(t('selectPeople'), 'group');
      try {
        const d = await api('/api/conversations/group', { method: 'POST',
          body: { title: el('group-title').value.trim() || t('newGroup'), memberIds: [...chosen.keys()] } });
        closeModal(); await refreshConversations(); openConversation(d.conversation.id);
      } catch (err) { toast(err.message, 'x'); }
    });
  });
}
el('new-chat').addEventListener('click', () => openNewChat('direct'));
el('new-group').addEventListener('click', () => openNewChat('group'));
el('placeholder-new').addEventListener('click', () => openNewChat('direct'));

/* ------------------------------------------------------------- settings */
function openSettings() {
  const me = store.me;
  const settings = { lastSeen: 'everyone', online: 'everyone', readReceipts: true, ...(me.settings || {}) };
  openModal(t('settings'), (body) => {
    body.innerHTML = `
      <div class="photo-field">
        <label class="avatar-edit" for="profile-photo">${avatarHtml(me.avatarUrl, me.displayName, 'lg')}
          <span class="edit-badge">${icon('camera')}</span></label>
        <div style="display:grid;gap:2px"><b style="font-family:var(--display);font-size:18px">${esc(me.displayName)}</b>
        <span style="color:var(--muted);font-size:var(--fs-small)">@${esc(me.username)}</span>
        <span style="color:var(--accent);font-size:var(--fs-small);font-weight:600">${esc(t('changePhoto'))}</span></div>
        <input id="profile-photo" type="file" accept="image/*" />
      </div>
      <div class="form">
        <label class="field"><span>${esc(t('displayName'))}</span><input id="profile-name" value="${esc(me.displayName)}" maxlength="40" /></label>
        <label class="field"><span>${esc(t('usernameLabel'))}</span><input id="profile-username" value="${esc(me.username)}" /></label>
        <label class="field"><span>${esc(t('aboutLabel'))}</span><input id="profile-bio" value="${esc(me.bio || '')}" maxlength="200" placeholder="${esc(t('aboutPh'))}" /></label>
        <button class="primary" id="save-profile" type="button">${esc(t('saveProfile'))}</button>
      </div>
      <div class="set-section"><h4>${esc(t('appearance'))}</h4>
        <div class="theme-swatches" id="theme-swatches">
          ${[['light', 'sw-light'], ['dark', 'sw-dark'], ['system', 'sw-system']].map(([v, cls]) =>
            `<button type="button" class="theme-swatch${themePref === v ? ' active' : ''}" data-theme-pref="${v}">
              <span class="swatch-preview ${cls}"><i></i><i></i><i></i></span>${esc(t(v))}</button>`).join('')}
        </div>
        <div class="set-card" style="margin-top:10px"><div class="set-row">
          <span class="sr-ico">${icon('globe')}</span>
          <span class="sr-text"><b>${esc(t('language'))}</b></span>
          <span class="seg" id="lang-seg" style="min-width:170px">
            <button type="button" data-lang="en" class="${lang === 'en' ? 'active' : ''}">English</button>
            <button type="button" data-lang="ar" class="${lang === 'ar' ? 'active' : ''}">العربية</button>
          </span></div></div>
      </div>
      <div class="set-section"><h4>${esc(t('privacySection'))}</h4><div class="set-card">
        ${[['lastSeen', 'clock', t('lastSeen'), t('lastSeenSub')], ['online', 'eye', t('onlineStatus'), t('onlineSub')]].map(([key, ico, label, sub]) => `
        <div class="set-row"><span class="sr-ico">${icon(ico)}</span>
          <span class="sr-text"><b>${esc(label)}</b><span>${esc(sub)}</span></span>
          <span class="seg" data-setting="${key}" style="min-width:170px">
            <button type="button" data-val="everyone" class="${settings[key] === 'everyone' ? 'active' : ''}">${esc(t('everyone'))}</button>
            <button type="button" data-val="nobody" class="${settings[key] === 'nobody' ? 'active' : ''}">${esc(t('nobody'))}</button>
          </span></div>`).join('')}
        <div class="set-row"><span class="sr-ico">${icon('check')}</span>
          <span class="sr-text"><b>${esc(t('readReceipts'))}</b><span>${esc(t('readReceiptsSub'))}</span></span>
          <button type="button" class="switch${settings.readReceipts ? ' on' : ''}" id="rr-switch" role="switch" aria-checked="${!!settings.readReceipts}" aria-label="${esc(t('readReceipts'))}"></button></div>
      </div></div>
      <div class="set-section"><h4>${esc(t('notifications'))}</h4><div class="set-card">
        <button class="set-row" id="enable-notifications" type="button"><span class="sr-ico">${icon('bell')}</span>
          <span class="sr-text"><b>${esc(t('enableNotifications'))}</b><span>${esc(t('notificationsSub'))}</span></span>
          <span class="chev">${icon('back')}</span></button>
      </div></div>
      <div class="set-section"><h4>${esc(t('account'))}</h4><div class="set-card">
        <button class="set-row" id="change-password" type="button"><span class="sr-ico">${icon('lock')}</span>
          <span class="sr-text"><b>${esc(t('changePassword'))}</b></span><span class="chev">${icon('back')}</span></button>
        <button class="set-row" id="sign-out" type="button"><span class="sr-ico">${icon('logout')}</span>
          <span class="sr-text"><b>${esc(t('signOut'))}</b></span><span class="chev">${icon('back')}</span></button>
      </div></div>
      <button class="ghost danger" id="delete-account" type="button" style="width:100%;padding:13px">${esc(t('deleteAccount'))}</button>`;
    el('profile-photo').addEventListener('change', async (ev) => {
      const file = ev.target.files && ev.target.files[0]; if (!file) return;
      try {
        const media = await uploadMedia(file);
        const d = await api('/api/users/me', { method: 'PATCH', body: { avatarId: media.id } });
        store.me = d.user; showApp(); openSettings(); refreshConversations();
        toast(t('photoUpdated'), 'camera');
      } catch (err) { toast(err.message, 'x'); }
    });
    el('save-profile').addEventListener('click', async () => {
      try {
        const d = await api('/api/users/me', { method: 'PATCH', body: {
          displayName: el('profile-name').value.trim(), username: el('profile-username').value.trim(),
          bio: el('profile-bio').value.trim() } });
        store.me = d.user; showApp(); await refreshConversations(); renderHeader();
        toast(t('profileSaved'));
      } catch (err) { toast(err.message, 'x'); }
    });
    $$('#theme-swatches [data-theme-pref]').forEach((b) => b.addEventListener('click', () => {
      setTheme(b.dataset.themePref);
      $$('#theme-swatches .theme-swatch').forEach((x) => x.classList.toggle('active', x === b));
    }));
    $$('#lang-seg [data-lang]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.lang !== lang) { setLang(b.dataset.lang); openSettings(); }
    }));
    const saveSettings = async (patch) => {
      Object.assign(settings, patch);
      try { const d = await api('/api/users/me/settings', { method: 'PATCH', body: patch });
        if (d && d.user) store.me = d.user; else store.me.settings = settings;
        toast(t('settingsSaved'), 'shield'); }
      catch (err) { toast(err.message, 'x'); }
    };
    $$('[data-setting]').forEach((seg) => seg.querySelectorAll('[data-val]').forEach((b) =>
      b.addEventListener('click', () => {
        seg.querySelectorAll('[data-val]').forEach((x) => x.classList.toggle('active', x === b));
        saveSettings({ [seg.dataset.setting]: b.dataset.val });
      })));
    el('rr-switch').addEventListener('click', (e) => {
      const on = !e.currentTarget.classList.contains('on');
      e.currentTarget.classList.toggle('on', on);
      e.currentTarget.setAttribute('aria-checked', on);
      saveSettings({ readReceipts: on });
    });
    el('enable-notifications').addEventListener('click', () => subscribeToPush(true));
    el('sign-out').addEventListener('click', () => { closeModal(); signOut(); });
    el('change-password').addEventListener('click', () => {
      openModal(t('changePassword'), (b2) => {
        b2.innerHTML = `<div class="form">
          <label class="field"><span>${esc(t('currentPassword'))}</span>
            <span class="pw-wrap"><input id="pw-current" type="password" autocomplete="current-password" />
            <button type="button" class="pw-toggle" data-pw2>${icon('eye')}</button></span></label>
          <label class="field"><span>${esc(t('newPassword'))}</span>
            <span class="pw-wrap"><input id="pw-new" type="password" autocomplete="new-password" />
            <button type="button" class="pw-toggle" data-pw2>${icon('eye')}</button></span>
            <small class="hint">${esc(t('passwordHint'))}</small></label>
          <button class="primary" id="pw-save" type="button">${esc(t('save'))}</button>
          <p class="error" id="pw-error" hidden></p></div>`;
        $$('[data-pw2]', b2).forEach((btn) => btn.addEventListener('click', () => {
          const inp = btn.parentElement.querySelector('input');
          inp.type = inp.type === 'password' ? 'text' : 'password';
          btn.innerHTML = icon(inp.type === 'password' ? 'eye' : 'eyeOff');
        }));
        el('pw-save').addEventListener('click', async () => {
          const err = el('pw-error');
          if (el('pw-new').value.length < 8) { err.textContent = t('shortPassword'); err.hidden = false; return; }
          try {
            await api('/api/auth/password', { method: 'POST',
              body: { currentPassword: el('pw-current').value, newPassword: el('pw-new').value } });
            closeModal(); toast(t('passwordChanged'), 'lock');
          } catch (ex) { err.textContent = ex.message; err.hidden = false; }
        });
      });
    });
    el('delete-account').addEventListener('click', () => {
      confirmDialog({ title: t('deleteAccount'), text: t('deleteAccountText'), actions: [
        { label: t('deleteAccount'), kind: 'danger', action: async () => {
          try { await api('/api/users/me', { method: 'DELETE' }); signOut(); }
          catch (err) { toast(err.message, 'x'); } } },
        { label: t('cancel') },
      ] });
    });
  }, { wide: true });
}
el('rail-settings').addEventListener('click', openSettings);
el('me-button').addEventListener('click', openSettings);

/* ------------------------------------------------------------- info panel */
function toggleInfo(force) {
  const show = force !== undefined ? force : !store.infoOpen;
  store.infoOpen = show;
  el('info-panel').hidden = !show;
  el('app').classList.toggle('info-open', show);
  if (show) renderInfo();
}
function closeInfo() { store.infoOpen = false; el('info-panel').hidden = true; el('app').classList.remove('info-open'); }
async function renderInfo() {
  const conv = activeConv(); if (!conv) return closeInfo();
  const state = convState(conv);
  const other = otherMember(conv);
  const msgs = store.messages.get(conv.id) || [];
  const media = msgs.filter((m) => m.type === 'image' && m.media && !m.deleted).slice(-9).reverse();
  const panel = el('info-panel');
  panel.innerHTML = `
    <div class="info-head"><h3>${esc(conv.type === 'group' ? t('groupInfo') : t('contactInfo'))}</h3>
      <button class="icon-btn" id="info-close" type="button" aria-label="${esc(t('close'))}">${icon('x')}</button></div>
    <div class="info-hero">${avatarHtml(conv.avatarUrl, conv.title)}
      <h3>${esc(conv.title)}</h3>
      <p>${conv.type === 'group' ? esc(t('members', { n: conv.members.length }))
        : esc('@' + (other ? other.username : '') + (other && other.bio ? ' · ' + other.bio : ''))}</p>
      ${conv.type === 'direct' && other ? `<p>${esc(other.online ? t('online') : lastSeenLabel(other.lastSeenAt))}</p>` : ''}
    </div>
    <div class="info-actions">
      <button class="info-chip${isMuted(conv) ? ' on' : ''}" id="info-mute" type="button">${icon(isMuted(conv) ? 'bellOff' : 'bell')}${esc(isMuted(conv) ? t('unmute') : t('mute'))}</button>
      <button class="info-chip" id="info-search" type="button">${icon('search')}${esc(t('search'))}</button>
      <button class="info-chip${state.archived ? ' on' : ''}" id="info-archive" type="button">${icon('archive')}${esc(state.archived ? t('unarchive') : t('archive'))}</button>
    </div>
    ${conv.type === 'group' ? `<div class="info-section">
      <div class="form"><label class="field"><span>${esc(t('renameGroup'))}</span>
        <input id="info-group-title" value="${esc(conv.title)}" maxlength="60" /></label>
        <button class="ghost" id="info-save-group" type="button">${esc(t('save'))}</button></div></div>` : ''}
    <div class="info-section"><h4>${esc(t('members', { n: conv.members.length }))}</h4>
      <div style="display:grid;gap:2px">${conv.members.map((m) => `
        <div class="person" style="cursor:default"><span class="avatar-wrap">${avatarHtml(m.avatarUrl, m.displayName)}
          ${m.online ? '<span class="presence-dot"></span>' : ''}</span>
          <span class="who"><b>${esc(m.displayName)}${m.id === store.me.id ? ` (${esc(t('you'))})` : ''}</b>
          <small>@${esc(m.username)} · ${esc(m.online ? t('online') : lastSeenLabel(m.lastSeenAt))}</small></span>
          ${m.role && m.role !== 'member' ? `<span class="role-tag">${esc(t(m.role) || m.role)}</span>` : ''}</div>`).join('')}
      </div>
      ${conv.type === 'group' ? `<button class="ghost" id="info-add-member" type="button" style="width:100%;margin-top:10px">${esc(t('addMember'))}</button>` : ''}
    </div>
    <div class="info-section"><h4>${esc(t('pinnedMessages'))}</h4>
      <div id="info-pinned" style="display:grid;gap:2px">
      ${store.pinned.length ? store.pinned.map((m) => `
        <button class="result-row" type="button" data-jump="${esc(m.id)}" style="grid-template-columns:34px minmax(0,1fr)">
          <span class="ae-ico" style="width:34px;height:34px;border-radius:50%;background:var(--panel-2);display:grid;place-items:center;color:var(--accent)">${icon('pin')}</span>
          <span class="result-main"><span class="result-snippet">${esc(msgPreviewText(m))}</span>
          <span class="result-snippet">${esc(timeShort(m.createdAt))}</span></span></button>`).join('')
        : `<p class="confirm-text">${esc(t('noPinned'))}</p>`}
      </div></div>
    ${media.length ? `<div class="info-section"><h4>${esc(t('sharedMedia'))}</h4>
      <div class="media-grid">${media.map((m) =>
        `<img src="${esc(mediaUrl(m.media.url))}" alt="${esc(t('photo'))}" data-full="${esc(mediaUrl(m.media.url))}" data-cap="${esc(m.text || '')}" loading="lazy" />`).join('')}
      </div></div>` : ''}
    <div class="info-section" style="display:grid;gap:9px">
      <button class="ghost" id="info-clear" type="button">${esc(t('clearChat'))}</button>
      ${conv.type === 'group' ? `<button class="ghost danger" id="info-leave" type="button">${esc(t('leaveGroup'))}</button>` : ''}
    </div>`;
  el('info-close').onclick = closeInfo;
  el('info-mute').onclick = (e) => { const r = e.currentTarget.getBoundingClientRect();
    openMenu(r.left, r.bottom + 6, muteItems(conv)); };
  el('info-search').onclick = () => { if (innerWidth <= 1020) closeInfo(); toggleChatSearch(true); };
  el('info-archive').onclick = () => patchConvState(conv, { archived: !state.archived },
    state.archived ? t('unarchivedToast') : t('archivedToast'), 'archive');
  el('info-clear').onclick = () => clearChat(conv);
  $$('#info-pinned [data-jump]').forEach((b) => b.onclick = () => jumpToMessage(conv.id, b.dataset.jump));
  $$('.media-grid img', panel).forEach((img) => img.onclick = () => openLightbox(img.dataset.full, img.dataset.cap));
  if (conv.type === 'group') {
    el('info-save-group').onclick = async () => {
      try { await api(`/api/conversations/${conv.id}`, { method: 'PATCH',
          body: { title: el('info-group-title').value.trim() } });
        await refreshConversations(); renderHeader(); renderInfo(); toast(t('profileSaved')); }
      catch (err) { toast(err.message, 'x'); }
    };
    el('info-add-member').onclick = () => {
      openModal(t('addMember'), (body) => {
        body.innerHTML = `<div class="form"><input id="add-search" placeholder="${esc(t('searchPeoplePh'))}" autocomplete="off" /></div>
          <div id="add-results" style="display:grid;gap:2px"></div>`;
        const search = debounce(async (q) => {
          if (!q) { el('add-results').innerHTML = ''; return; }
          try {
            const d = await api(`/api/users/search?q=${encodeURIComponent(q)}`);
            const wrap = el('add-results'); wrap.innerHTML = '';
            (d.users || []).filter((u) => !conv.members.some((m) => m.id === u.id)).forEach((u) => {
              const row = document.createElement('button'); row.type = 'button'; row.className = 'person';
              row.innerHTML = `${avatarHtml(u.avatarUrl, u.displayName)}<span class="who"><b>${esc(u.displayName)}</b><small>@${esc(u.username)}</small></span>${icon('plus')}`;
              row.onclick = async () => {
                try { await api(`/api/conversations/${conv.id}/members`, { method: 'POST', body: { userId: u.id } });
                  closeModal(); await refreshConversations(); renderHeader(); renderInfo(); toast(t('memberAdded'), 'group'); }
                catch (err) { toast(err.message, 'x'); }
              };
              wrap.appendChild(row);
            });
            if (!wrap.children.length) wrap.innerHTML = `<p class="confirm-text">${esc(t('noPeople'))}</p>`;
          } catch (err) { toast(err.message, 'x'); }
        }, 220);
        el('add-search').addEventListener('input', (e) => search(e.target.value.trim()));
      });
    };
    el('info-leave').onclick = () => confirmDialog({ title: t('leaveGroup'), text: t('leaveText'), actions: [
      { label: t('leave'), kind: 'danger', action: async () => {
        try { await api(`/api/conversations/${conv.id}/members/${store.me.id}`, { method: 'DELETE' });
          closeConversation(); await refreshConversations(); }
        catch (err) { toast(err.message, 'x'); } } },
      { label: t('cancel') },
    ] });
  }
}

/* ------------------------------------------------------------- push */
async function subscribeToPush(explicit) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    if (explicit) toast(t('voiceUnsupported'), 'bell'); return;
  }
  try {
    if (!store.config) store.config = await api('/api/config');
    if (!store.config.vapidPublicKey) { if (explicit) toast(t('notificationsSub'), 'bell'); return; }
    const reg = await navigator.serviceWorker.register('/sw.js');
    let perm = Notification.permission;
    if (perm === 'default' && explicit) perm = await Notification.requestPermission();
    if (perm !== 'granted') { if (explicit) toast(t('notificationsSub'), 'bellOff'); return; }
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(store.config.vapidPublicKey) });
    await api('/api/push/subscribe', { method: 'POST', body: sub.toJSON() });
    if (explicit) toast(t('notificationsOn'), 'bell');
  } catch (err) { if (explicit) toast(err.message, 'x'); }
}
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64); const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
function notify(msg) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  if (document.visibilityState === 'visible') return;
  const conv = convById(msg.conversationId);
  if (conv && isMuted(conv)) return;
  const sender = conv && memberOf(conv, msg.senderId);
  new Notification(conv ? conv.title : 'SendIt', {
    body: (sender && conv.type === 'group' ? sender.displayName + ': ' : '') + msgPreviewText(msg),
    icon: '/icon-192.png', tag: msg.conversationId });
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (ev) => {
    if (ev.data && ev.data.type === 'open-conversation' && ev.data.conversationId)
      openConversation(ev.data.conversationId);
  });
}

/* ------------------------------------------------------------- global keys + boot */
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (store.me) { el('app').classList.remove('chat-open'); el('conversation-search').focus(); el('conversation-search').select(); }
  }
  if (e.key === 'Escape') {
    closeMenu();
    if (!el('modal').hidden) closeModal();
    else if (!el('emoji-picker').hidden) el('emoji-picker').hidden = true;
    else if (!el('chat-search').hidden) toggleChatSearch(false);
    else if (store.infoOpen) closeInfo();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && store.activeId) markRead(store.activeId);
});
(async function boot() {
  applyLang();
  try { store.config = await api('/api/config'); } catch { /* offline ok */ }
  if (!store.token) return showAuth();
  try {
    const data = await api('/api/auth/me');
    store.me = data.user;
    showApp(); connectSocket();
    renderPanelSkeleton();
    await refreshConversations();
    subscribeToPush();
  } catch { signOut(); toast(t('sessionExpired'), 'lock'); }
})();

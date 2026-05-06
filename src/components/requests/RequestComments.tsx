
'use client';

import React, { useState } from 'react';
import { 
  useFirestore, 
  useCollection, 
  useMemoFirebase, 
  useUser, 
  useDoc,
  addDocumentNonBlocking
} from '@/firebase';
import { collection, query, orderBy, serverTimestamp, doc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { MessageSquare, Send, Loader2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';

interface RequestCommentsProps {
  requestId: string;
}

export function RequestComments({ requestId }: RequestCommentsProps) {
  const firestore = useFirestore();
  const { user } = useUser();
  const [commentText, setCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const userDocRef = useMemoFirebase(() => user ? doc(firestore, 'users', user.uid) : null, [firestore, user]);
  const { data: userProfile } = useDoc(userDocRef);

  const commentsQuery = useMemoFirebase(() => {
    return query(
      collection(firestore, 'requests', requestId, 'comments'),
      orderBy('createdAt', 'asc')
    );
  }, [firestore, requestId]);

  const { data: comments, isLoading } = useCollection(commentsQuery);

  const handleAddComment = () => {
    if (!commentText.trim() || !user) return;

    setIsSubmitting(true);
    addDocumentNonBlocking(collection(firestore, 'requests', requestId, 'comments'), {
      userId: user.uid,
      userEmail: user.email,
      displayName: userProfile?.displayName || user.email?.split('@')[0] || 'مستخدم',
      text: commentText.trim(),
      createdAt: serverTimestamp()
    });

    setCommentText('');
    setIsSubmitting(false);
  };

  return (
    <div className="flex flex-col h-[400px] bg-slate-50/50 rounded-2xl overflow-hidden border">
      <div className="p-4 bg-white border-b flex items-center gap-2">
        <MessageSquare className="w-4 h-4 text-primary" />
        <h3 className="font-bold text-sm">ملاحظات ومتابعة الطلب</h3>
      </div>

      <ScrollArea className="flex-1 p-4">
        {isLoading ? (
          <div className="flex justify-center p-8">
            <Loader2 className="w-6 h-6 animate-spin text-slate-300" />
          </div>
        ) : comments?.length === 0 ? (
          <div className="text-center p-8 text-slate-400 text-xs">
            لا توجد ملاحظات على هذا الطلب بعد.
          </div>
        ) : (
          <div className="space-y-4">
            {comments?.map((comment) => (
              <div key={comment.id} className={`flex flex-col ${comment.userId === user?.uid ? 'items-start' : 'items-end'}`}>
                <div className="flex items-center gap-2 mb-1">
                   <span className="text-[10px] font-bold text-slate-500">{comment.displayName}</span>
                   <span className="text-[8px] text-slate-400">
                     {comment.createdAt?.toDate() ? formatDistanceToNow(comment.createdAt.toDate(), { addSuffix: true, locale: ar }) : 'الآن'}
                   </span>
                </div>
                <div className={`p-3 rounded-2xl text-xs max-w-[80%] shadow-sm ${
                  comment.userId === user?.uid 
                  ? 'bg-primary text-white rounded-tr-none' 
                  : 'bg-white text-slate-700 rounded-tl-none border'
                }`}>
                  {comment.text}
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      <div className="p-4 bg-white border-t flex gap-2">
        <Input 
          placeholder="اكتب ملاحظة..." 
          className="h-10 rounded-xl bg-slate-50 border-none text-xs"
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
        />
        <Button 
          size="icon" 
          className="h-10 w-10 rounded-xl shrink-0"
          onClick={handleAddComment}
          disabled={!commentText.trim() || isSubmitting}
        >
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

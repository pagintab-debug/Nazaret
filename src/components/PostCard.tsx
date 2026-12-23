import React, { useEffect, useState } from 'react';
import { Heart, MessageCircle, Pin, Trash2, Send } from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, generateSafeId, handleFirestoreError, OperationType } from '../lib/firebase';
import { formatRelativeDate } from '../lib/seedData';
import { useChurch } from '../context/ChurchContext';
import { MediaImage } from './MediaImage';
import { FIELD_LIMITS, type Post, type PostComment } from '../types/gbkp';

interface PostCardProps {
  post: Post;
  onSelectKategorial?: (k: Post['kategorial']) => void;
}

export const PostCard: React.FC<PostCardProps> = ({ post, onSelectKategorial }) => {
  const { user, member, isAdmin, isApproved, logActivity, showToast } = useChurch();
  const [liked, setLiked] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [commentSending, setCommentSending] = useState(false);

  const canModify = !post.isDemo && !!user && (isAdmin || user.uid === post.authorId);

  useEffect(() => {
    if (post.isDemo || !user) {
      setLiked(false);
      return;
    }
    let mounted = true;
    getDoc(doc(db, 'posts', post.id, 'likes', user.uid))
      .then((snap) => {
        if (mounted) setLiked(snap.exists());
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [post.id, post.isDemo, user?.uid]);

  useEffect(() => {
    if (!showComments || post.isDemo) return;
    const q = query(
      collection(db, 'posts', post.id, 'comments'),
      orderBy('createdAt', 'asc'),
      limit(50)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setComments(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PostComment, 'id'>) }))
        );
      },
      (err) => console.warn('Comments listener:', err.message)
    );
    return unsub;
  }, [showComments, post.id, post.isDemo]);

  const handleToggleLike = async () => {
    if (post.isDemo) {
      showToast('Ini pratinjau awal. Admin dapat mengisi data contoh di Dashboard Admin.', 'info');
      return;
    }
    if (!user || !isApproved) {
      showToast('Masuk sebagai jemaat yang disetujui untuk menyukai postingan.', 'info');
      return;
    }
    if (likeBusy) return;
    setLikeBusy(true);
    const likeRef = doc(db, 'posts', post.id, 'likes', user.uid);
    const postRef = doc(db, 'posts', post.id);
    try {
      if (liked) {
        await deleteDoc(likeRef);
        await updateDoc(postRef, {
          likesCount: increment(-1),
          updatedAt: serverTimestamp(),
        });
        setLiked(false);
      } else {
        await setDoc(likeRef, {
          userId: user.uid,
          createdAt: serverTimestamp(),
        });
        await updateDoc(postRef, {
          likesCount: increment(1),
          updatedAt: serverTimestamp(),
        });
        setLiked(true);
        await logActivity(
          'POST_LIKED',
          `Menyukai postingan: ${(post.title || post.body).slice(0, 80)}`,
          post.kategorial,
          post.id
        );
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `posts/${post.id}`);
    } finally {
      setLikeBusy(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (post.isDemo) return;
    if (!user || !isApproved) {
      showToast('Masuk sebagai jemaat yang disetujui untuk menulis komentar.', 'info');
      return;
    }
    const clean = commentText.trim();
    if (!clean) return;
    setCommentSending(true);
    try {
      const commentId = generateSafeId('cmt');
      await setDoc(doc(db, 'posts', post.id, 'comments', commentId), {
        authorId: user.uid,
        authorName: (member?.displayName || user.displayName || 'Jemaat').slice(0, 80),
        authorAvatar: member?.avatarData || '',
        body: clean.slice(0, FIELD_LIMITS.commentBody),
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'posts', post.id), {
        commentsCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      await logActivity(
        'COMMENT_ADDED',
        `Berkomentar pada: ${(post.title || post.body).slice(0, 80)}`,
        post.kategorial,
        post.id
      );
      setCommentText('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `posts/${post.id}/comments`);
    } finally {
      setCommentSending(false);
    }
  };

  const handleTogglePin = async () => {
    if (!isAdmin || post.isDemo) return;
    try {
      await updateDoc(doc(db, 'posts', post.id), {
        pinned: !post.pinned,
        updatedAt: serverTimestamp(),
      });
      showToast(post.pinned ? 'Sematkan dilepas.' : 'Postingan disematkan di atas.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `posts/${post.id}`);
    }
  };

  const handleDelete = async () => {
    if (!canModify || !window.confirm('Hapus postingan ini?')) return;
    try {
      await deleteDoc(doc(db, 'posts', post.id));
      showToast('Postingan dihapus.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `posts/${post.id}`);
    }
  };

  const hasPhoto = Boolean(post.imageUrl || post.mediaId);

  return (
    <article className="bg-white border border-[#E5DDD2] rounded-2xl overflow-hidden">
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#F7ECEC] border border-[#E5DDD2] overflow-hidden shrink-0 flex items-center justify-center text-[#9B1C22] font-semibold text-sm">
              {post.authorAvatar ? (
                <img
                  src={post.authorAvatar}
                  alt={post.authorName}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                post.authorName.charAt(0).toUpperCase()
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-sm text-[#191413] truncate">
                  {post.authorName}
                </span>
                {post.pinned && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#9B1C22]">
                    <Pin className="w-3 h-3" />
                    Disematkan
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-[#665B55] mt-0.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => onSelectKategorial?.(post.kategorial)}
                  className="hover:text-[#9B1C22] font-medium transition-colors"
                >
                  {post.kategorial === 'UMUM' ? 'Semua Sektor' : post.kategorial}
                </button>
                <span aria-hidden="true">·</span>
                <span>{post.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {post.isDemo ? 'Warta Contoh' : formatRelativeDate(post.createdAt)}
                </span>
              </div>
            </div>
          </div>

          {canModify && (
            <div className="flex items-center gap-1 shrink-0">
              {isAdmin && (
                <button
                  type="button"
                  onClick={handleTogglePin}
                  title={post.pinned ? 'Lepas sematan' : 'Sematkan'}
                  className={`p-2 rounded-lg transition-colors ${
                    post.pinned
                      ? 'text-[#9B1C22] bg-[#F7ECEC]'
                      : 'text-[#665B55] hover:bg-[#F3EFE9]'
                  }`}
                >
                  <Pin className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleDelete}
                title="Hapus postingan"
                className="p-2 rounded-lg text-[#665B55] hover:text-[#9B1C22] hover:bg-[#F7ECEC] transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {post.title && (
          <h3 className="font-display text-lg font-bold text-[#191413] mt-3 leading-snug text-balance">
            {post.title}
          </h3>
        )}

        <p className="mt-2 text-[15px] text-[#352E2B] leading-relaxed whitespace-pre-line">
          {post.body}
        </p>
      </div>

      {hasPhoto && (
        <div className="border-y border-[#E5DDD2] bg-[#F3EFE9] aspect-[16/10] w-full overflow-hidden">
          <MediaImage
            mediaId={post.mediaId}
            imageUrl={post.imageUrl}
            alt={post.title || `Foto kegiatan ${post.kategorial}`}
            fallbackLabel="Foto Kegiatan GBKP"
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="px-4 sm:px-5 py-2.5 flex items-center gap-4 border-t border-[#E5DDD2]/60">
        <button
          type="button"
          onClick={handleToggleLike}
          disabled={likeBusy}
          className={`inline-flex items-center gap-1.5 min-h-[40px] px-2.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
            liked
              ? 'text-[#9B1C22] bg-[#F7ECEC]'
              : 'text-[#665B55] hover:text-[#191413] hover:bg-[#F3EFE9]'
          }`}
        >
          <Heart className={`w-4 h-4 ${liked ? 'fill-[#9B1C22]' : ''}`} />
          <span className="tabular-nums">{post.likesCount || 0}</span>
          <span>Amin / Suka</span>
        </button>

        <button
          type="button"
          onClick={() => setShowComments((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 min-h-[40px] px-2.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
            showComments
              ? 'text-[#191413] bg-[#F3EFE9]'
              : 'text-[#665B55] hover:text-[#191413] hover:bg-[#F3EFE9]'
          }`}
        >
          <MessageCircle className="w-4 h-4" />
          <span className="tabular-nums">{post.commentsCount || 0}</span>
          <span>Komentar</span>
        </button>
      </div>

      {showComments && (
        <div className="px-4 sm:px-5 pb-4 pt-2 border-t border-[#E5DDD2] bg-[#FAF8F5]">
          {post.isDemo ? (
            <p className="text-xs text-[#665B55] py-2">
              Komentar tersedia setelah Admin memuat data awal atau jemaat membuat postingan baru.
            </p>
          ) : (
            <>
              <div className="space-y-2.5 mb-3">
                {comments.length === 0 ? (
                  <p className="text-xs text-[#665B55] py-1">
                    Belum ada komentar. Jadilah yang pertama menyapa atau mengaminkan.
                  </p>
                ) : (
                  comments.map((cmt) => (
                    <div key={cmt.id} className="flex items-start gap-2.5 text-sm">
                      <div className="w-7 h-7 rounded-full bg-white border border-[#E5DDD2] overflow-hidden shrink-0 flex items-center justify-center text-xs font-semibold text-[#9B1C22]">
                        {cmt.authorAvatar ? (
                          <img
                            src={cmt.authorAvatar}
                            alt={cmt.authorName}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          cmt.authorName.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="flex-1 bg-white border border-[#E5DDD2] rounded-xl px-3 py-2">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-semibold text-[#191413]">{cmt.authorName}</span>
                          <span className="text-[#8E827A] tabular-nums">
                            {formatRelativeDate(cmt.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm text-[#352E2B] mt-0.5 leading-snug">{cmt.body}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {isApproved ? (
                <form onSubmit={handleAddComment} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    maxLength={FIELD_LIMITS.commentBody}
                    placeholder="Tulis komentar atau dukungan doa..."
                    className="flex-1 px-3 py-2 rounded-lg border border-[#E5DDD2] bg-white text-sm text-[#191413] placeholder:text-[#8E827A] focus:outline-none focus:border-[#9B1C22]"
                  />
                  <button
                    type="submit"
                    disabled={commentSending || !commentText.trim()}
                    className="min-h-[40px] px-3.5 rounded-lg bg-[#191413] text-white text-xs font-semibold hover:bg-[#9B1C22] disabled:opacity-50 transition-colors inline-flex items-center gap-1.5"
                    aria-label="Kirim komentar"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Kirim</span>
                  </button>
                </form>
              ) : (
                <p className="text-xs text-[#665B55]">
                  Masuk sebagai jemaat yang sudah disetujui untuk ikut berkomentar.
                </p>
              )}
            </>
          )}
        </div>
      )}
    </article>
  );
};

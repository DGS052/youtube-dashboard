import React, { useState, useEffect } from 'react';
import './App.css';
import { Toaster, toast } from 'react-hot-toast';
import { FaEye, FaThumbsUp, FaComment, FaEdit, FaTrash, FaReply } from 'react-icons/fa';

const API_BASE_URL = 'http://localhost:3000';
const MY_VIDEO_ID = 'SUkbctHiREI';

function Home() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [videoDetails, setVideoDetails] = useState(null);
  const [comments, setComments] = useState([]);
  const [notes, setNotes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [tempTitle, setTempTitle] = useState('');
  const [tempDescription, setTempDescription] = useState('');
  const [newComment, setNewComment] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [newNote, setNewNote] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const videoRes = await fetch(`${API_BASE_URL}/api/video-details?videoId=${MY_VIDEO_ID}`);
      if (videoRes.status === 401) {
        setIsLoggedIn(false);
        setIsLoading(false);
        return;
      }
      const videoData = await videoRes.json();
      setVideoDetails(videoData.details);
      setComments(videoData.comments);

      const notesRes = await fetch(`${API_BASE_URL}/api/notes?videoId=${MY_VIDEO_ID}`);
      const notesData = await notesRes.json();
      setNotes(notesData);

      setIsLoggedIn(true);
    } catch (error) {
      console.error("Data fetch karne me error:", error);
      setIsLoggedIn(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = () => {
    window.location.href = `${API_BASE_URL}/auth/google`;
  };

  const handleEditToggle = () => {
    if (!isEditing && videoDetails) {
      setTempTitle(videoDetails.snippet.title);
      setTempDescription(videoDetails.snippet.description);
    }
    setIsEditing(!isEditing);
  };

  const handleSaveDetails = async () => {
    const promise = fetch(`${API_BASE_URL}/api/update-video?videoId=${MY_VIDEO_ID}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: tempTitle, description: tempDescription }),
    });

    toast.promise(promise, {
      loading: 'Saving...',
      success: 'Video details updated!',
      error: 'Could not save.',
    });

    await promise;
    setIsEditing(false);
    fetchData();
  };

  const handlePostComment = async () => {
    if (!newComment.trim()) return;
    const promise = fetch(`${API_BASE_URL}/api/comments/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ videoId: MY_VIDEO_ID, text: newComment }),
    });

    toast.promise(promise, {
      loading: 'Posting comment...',
      success: 'Comment posted!',
      error: 'Failed to post comment.',
    });

    setNewComment('');
    await promise;
    setTimeout(fetchData, 2000);
  };

  const handlePostReply = async (parentId) => {
    if (!replyText.trim()) return;
    const promise = fetch(`${API_BASE_URL}/api/comments/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ parentId: parentId, text: replyText }),
    });

    toast.promise(promise, {
      loading: 'Posting reply...',
      success: 'Reply posted!',
      error: 'Failed to post reply.',
    });

    setReplyTo(null);
    setReplyText('');
    await promise;
    setTimeout(fetchData, 2000);
  };

  const handleDeleteComment = async (commentId) => {
    if (window.confirm("Are you sure you want to delete this comment?")) {
      const promise = fetch(`${API_BASE_URL}/api/comments/delete?commentId=${commentId}`, {
        method: 'DELETE',
      });

      toast.promise(promise, {
        loading: 'Deleting...',
        success: 'Comment deleted!',
        error: 'Failed to delete.',
      });

      await promise;
      setTimeout(fetchData, 2000);
    }
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) return;
    const tags = newNote.match(/#\w+/g)?.map(tag => tag.substring(1)) || [];
    const text = newNote.replace(/#\w+/g, '').trim();

    await fetch(`${API_BASE_URL}/api/notes/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ videoId: MY_VIDEO_ID, text, tags }),
    });
    toast.success('Note added!');
    setNewNote('');
    fetchData();
  };

  const filteredNotes = notes.filter(note =>
    note.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
    note.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  if (isLoading) {
    return <div className="loading">Loading Dashboard...</div>;
  }

  if (!isLoggedIn) {
    return (
      <div className="login-container">
        <h1>Welcome to YouTube Companion</h1>
        <p>Please log in with your YouTube account to manage your video.</p>
        <button onClick={handleLogin} className="login-btn">Login with Google</button>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <Toaster position="top-right" />

      <header className="dashboard-header">
        <h1>YouTube Companion Dashboard</h1>
      </header>

      <main className="dashboard-main">
        <section className="card video-details">
          <h2>Video Details</h2>
          {isEditing ? (
            <div className="edit-form">
              <input type="text" value={tempTitle} onChange={(e) => setTempTitle(e.target.value)} />
              <textarea value={tempDescription} onChange={(e) => setTempDescription(e.target.value)} rows="4"></textarea>
              <div className="btn-group">
                <button onClick={handleSaveDetails} className="btn-primary">Save</button>
                <button onClick={handleEditToggle} className="btn-secondary">Cancel</button>
              </div>
            </div>
          ) : (
            videoDetails && <div>
              <h3>{videoDetails.snippet.title}</h3>
              <p>{videoDetails.snippet.description}</p>
              <div className="stats">
                <span><FaEye /> {videoDetails.statistics.viewCount}</span>
                <span><FaThumbsUp /> {videoDetails.statistics.likeCount}</span>
                <span><FaComment /> {videoDetails.statistics.commentCount}</span>
              </div>
              <button onClick={handleEditToggle} className="btn-primary edit-btn">
                <FaEdit /> Edit Title & Description
              </button>
            </div>
          )}
        </section>

        <div className="columns">
          <section className="card comments-section">
            <h2>Comments</h2>
            <div className="comment-input">
              <textarea value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Add a public comment..." rows="3" />
              <button onClick={handlePostComment} className="btn-primary">Comment</button>
            </div>
            <div className="comment-list">
              {comments.map(thread => {
                const comment = thread.snippet.topLevelComment;
                return (
                  <div key={comment.id} className="comment">
                    <p><strong>{comment.snippet.authorDisplayName}</strong></p>
                    <p dangerouslySetInnerHTML={{ __html: comment.snippet.textDisplay }} />
                    <div className="comment-actions">
                      <button onClick={() => setReplyTo(comment.id)} className="action-btn">
                        <FaReply /> Reply
                      </button>
                      {comment.snippet.canRate && (
                        <button onClick={() => handleDeleteComment(comment.id)} className="action-btn delete-btn">
                          <FaTrash /> Delete
                        </button>
                      )}
                    </div>
                    {replyTo === comment.id && (
                      <div className="reply-input">
                        <input type="text" value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder={`Replying...`} />
                        <button onClick={() => handlePostReply(comment.id)} className="btn-secondary">Send</button>
                        <button onClick={() => setReplyTo(null)} className="btn-secondary">Cancel</button>
                      </div>
                    )}
                    {thread.replies && (
                      <div className="replies">
                        {thread.replies.comments.map(reply => (
                          <div key={reply.id} className="comment reply">
                            <p><strong>{reply.snippet.authorDisplayName}</strong></p>
                            <p dangerouslySetInnerHTML={{ __html: reply.snippet.textDisplay }} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          <section className="card notes-section">
            <h2>Private Notes</h2>
            <div className="note-input">
              <textarea value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Jot down ideas... Use #tags." rows="4" />
              <button onClick={handleAddNote} className="btn-primary">Add Note</button>
            </div>
            <div className="note-search">
              <input type="text" placeholder="Search notes..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
            <div className="note-list">
              {filteredNotes.map(note => (
                <div key={note._id} className="note">
                  <p>{note.text}</p>
                  {note.tags.length > 0 && (
                    <div className="tags">
                      {note.tags.map(tag => <span key={tag} className="tag">#{tag}</span>)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default Home;
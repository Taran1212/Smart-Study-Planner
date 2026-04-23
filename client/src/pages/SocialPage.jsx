import { useEffect, useState } from "react";
import api from "../api/client";
import AppShell from "../components/AppShell";
import { useAuth } from "../context/AuthContext";

const SocialPage = () => {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState([]);
  const [requests, setRequests] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadLeaderboard = async () => {
    const response = await api.get("/social/leaderboard");
    setLeaderboard(response.data);
  };

  const loadRequests = async () => {
    const response = await api.get("/social/requests");
    setRequests(response.data);
  };

  useEffect(() => {
    loadLeaderboard();
    loadRequests();
  }, []);

  const handleSearch = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const response = await api.get(`/social/search?username=${searchQuery}`);
      setSearchResults(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Search failed");
    }
  };

  const sendRequest = async (targetUsername) => {
    setError("");
    setMessage("");
    try {
      await api.post("/social/request", { targetUsername });
      setMessage("Request sent!");
      setSearchResults([]);
      setSearchQuery("");
    } catch (err) {
      setError(err.response?.data?.message || "Request failed");
    }
  };

  const acceptRequest = async (requestId) => {
    setError("");
    setMessage("");
    try {
      await api.post("/social/accept", { requestId });
      setMessage("Friend request accepted!");
      loadRequests();
      loadLeaderboard();
    } catch (err) {
      setError(err.response?.data?.message || "Accept failed");
    }
  };

  return (
    <AppShell 
      title="Social" 
      subtitle="Connect with friends and climb the leaderboard."
    >
      {(error || message) && (
        <div className={error ? "banner error-banner" : "banner success-banner"}>
          {error || message}
        </div>
      )}

      <div className="feature-grid">
        <section className="wide-card stack">
          <div className="section-heading">
            <h3>Find Friends</h3>
            <span>Search by username</span>
          </div>
          <form onSubmit={handleSearch} className="stack compact">
            <input 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter username..."
            />
            <button className="btn-primary" type="submit">Search</button>
          </form>

          {searchResults.length > 0 && (
            <div className="task-list" style={{ marginTop: "1rem" }}>
              {searchResults.map((u) => (
                <div className="task-item" key={u._id}>
                  <div>
                    <strong>{u.username}</strong>
                    <p>{u.name}</p>
                  </div>
                  <button className="btn-secondary" onClick={() => sendRequest(u.username)}>
                    Add Friend
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="wide-card stack">
          <div className="section-heading">
            <h3>Friend Requests</h3>
            <span>{requests.length} pending</span>
          </div>
          {requests.length === 0 ? (
            <p className="muted">No pending requests.</p>
          ) : (
            <div className="task-list">
              {requests.map((req) => (
                <div className="task-item" key={req._id}>
                  <div>
                    <strong>{req.from.username}</strong>
                    <p>{req.from.name}</p>
                  </div>
                  <button className="btn-primary" onClick={() => acceptRequest(req._id)}>
                    Accept
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="wide-card stack">
        <div className="section-heading">
          <h3>Weekly Leaderboard</h3>
          <span className="accent-text">Global rankings</span>
        </div>
        <div className="task-list">
          <div className="task-item" style={{ borderBottom: "2px solid var(--border)", borderRadius: "0" }}>
            <div style={{ display: "grid", gridTemplateColumns: "50px 1fr 100px", width: "100%", fontWeight: "bold" }}>
              <span>Rank</span>
              <span>User</span>
              <span style={{ textAlign: "right" }}>Weekly Pts</span>
            </div>
          </div>
          {leaderboard.map((u, index) => (
            <div className="task-item" key={u._id}>
              <div style={{ display: "grid", gridTemplateColumns: "50px 1fr 100px", width: "100%", alignItems: "center" }}>
                <span style={{ fontSize: "1.2rem", fontWeight: "bold", color: index < 3 ? "var(--primary)" : "inherit" }}>
                  #{index + 1}
                </span>
                <div>
                  <strong>{u.username} {u.username === user?.username && "(You)"}</strong>
                  <p>{u.name}</p>
                </div>
                <strong style={{ textAlign: "right", color: "var(--primary)" }}>{u.weeklyPoints}</strong>
              </div>
            </div>
          ))}
        </div>
      </section>
    </AppShell>
  );
};

export default SocialPage;

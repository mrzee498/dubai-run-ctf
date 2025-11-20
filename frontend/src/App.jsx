import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, Cell, PieChart, Pie } from 'recharts';
import { Trophy, Flag, Users, Settings, Award, TrendingUp, LogOut, Lock, UserCircle, Download } from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

const CTFPlatform = () => {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || 'null'));
  const [activeTab, setActiveTab] = useState('leaderboard');

  // Login state
  const [isLoginAdmin, setIsLoginAdmin] = useState(false);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');

  // Data state
  const [teams, setTeams] = useState([]);
  const [challenges, setChallenges] = useState([]);
  const [solvedChallenges, setSolvedChallenges] = useState([]);
  const [categoryStats, setCategoryStats] = useState([]);
  const [scoreHistory, setScoreHistory] = useState([]);
  const [submissionDetails, setSubmissionDetails] = useState([]);
  const [challengeComparison, setChallengeComparison] = useState([]);
  const [message, setMessage] = useState('');

  // Admin forms
  const [teamForm, setTeamForm] = useState({ team_name: '', password: '' });
  const [challengeForm, setChallengeForm] = useState({
    name: '',
    description: '',
    category: 'Web',
    points: '',
    flag: '',
    difficulty: 'Easy'
  });

  // Student submission
  const [selectedChallenge, setSelectedChallenge] = useState('');
  const [flagInput, setFlagInput] = useState('');

  // Fetch data
  const fetchData = async () => {
    if (!token) return;

    const headers = { 'Authorization': `Bearer ${token}` };

    try {
      // Fetch teams/leaderboard
      const teamsRes = await fetch(`${API_URL}/leaderboard`, { headers });
      if (teamsRes.ok) {
        const teamsData = await teamsRes.json();
        setTeams(teamsData);
      }

      // Fetch challenges
      const challengesRes = await fetch(`${API_URL}/challenges`, { headers });
      if (challengesRes.ok) {
        const challengesData = await challengesRes.json();
        setChallenges(challengesData);
      }

      // Fetch solved challenges for students
      if (!user?.isAdmin) {
        const solvedRes = await fetch(`${API_URL}/team/solved`, { headers });
        if (solvedRes.ok) {
          const solvedData = await solvedRes.json();
          setSolvedChallenges(solvedData);
        }
      }

      // Fetch statistics
      const statsRes = await fetch(`${API_URL}/statistics/categories`, { headers });
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setCategoryStats(statsData);
      }

      const historyRes = await fetch(`${API_URL}/statistics/score-history`, { headers });
      if (historyRes.ok) {
        const historyData = await historyRes.json();
        setScoreHistory(historyData);
      }

      // Fetch detailed submission statistics (admin only)
      if (user?.isAdmin) {
        const detailsRes = await fetch(`${API_URL}/admin/submission-details`, { headers });
        if (detailsRes.ok) {
          const detailsData = await detailsRes.json();
          setSubmissionDetails(detailsData);
        }

        const comparisonRes = await fetch(`${API_URL}/statistics/challenge-comparison`, { headers });
        if (comparisonRes.ok) {
          const comparisonData = await comparisonRes.json();
          setChallengeComparison(comparisonData);
        }
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  useEffect(() => {
    if (token) {
      fetchData();
      const interval = setInterval(fetchData, 10000); // Refresh every 10 seconds
      return () => clearInterval(interval);
    }
  }, [token]);

  // Login handler
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');

    const endpoint = isLoginAdmin ? '/admin/login' : '/team/login';
    const body = isLoginAdmin 
      ? { username: loginForm.username, password: loginForm.password }
      : { team_name: loginForm.username, password: loginForm.password };

    try {
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data));
        setToken(data.token);
        setUser(data);
        setLoginForm({ username: '', password: '' });
      } else {
        setLoginError(data.error || 'Login failed');
      }
    } catch (error) {
      setLoginError('Network error. Please try again.');
    }
  };

  // Logout handler
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setActiveTab('leaderboard');
  };

  // Admin: Create team
  const handleCreateTeam = async (e) => {
    e.preventDefault();
    
    try {
      const res = await fetch(`${API_URL}/admin/teams`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(teamForm)
      });

      const data = await res.json();

      if (res.ok) {
        showMessage(`Team "${teamForm.team_name}" created successfully!`, 'success');
        setTeamForm({ team_name: '', password: '' });
        fetchData();
      } else {
        showMessage(data.error || 'Failed to create team', 'error');
      }
    } catch (error) {
      showMessage('Network error', 'error');
    }
  };

  // Admin: Create challenge
  const handleCreateChallenge = async (e) => {
    e.preventDefault();

    try {
      const res = await fetch(`${API_URL}/admin/challenges`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...challengeForm,
          points: parseInt(challengeForm.points)
        })
      });

      const data = await res.json();

      if (res.ok) {
        showMessage(`Challenge "${challengeForm.name}" created successfully!`, 'success');
        setChallengeForm({
          name: '',
          description: '',
          category: 'Web',
          points: '',
          flag: '',
          difficulty: 'Easy'
        });
        fetchData();
      } else {
        showMessage(data.error || 'Failed to create challenge', 'error');
      }
    } catch (error) {
      showMessage('Network error', 'error');
    }
  };

  // Admin: Delete team
  const handleDeleteTeam = async (teamId) => {
    if (!window.confirm('Are you sure you want to delete this team?')) return;

    try {
      const res = await fetch(`${API_URL}/admin/teams/${teamId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        showMessage('Team deleted successfully', 'success');
        fetchData();
      }
    } catch (error) {
      showMessage('Error deleting team', 'error');
    }
  };

  // Admin: Delete challenge
  const handleDeleteChallenge = async (challengeId) => {
    if (!window.confirm('Are you sure you want to delete this challenge?')) return;

    try {
      const res = await fetch(`${API_URL}/admin/challenges/${challengeId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        showMessage('Challenge deleted successfully', 'success');
        fetchData();
      }
    } catch (error) {
      showMessage('Error deleting challenge', 'error');
    }
  };

  // Student: Submit flag
  const handleFlagSubmit = async (e) => {
    e.preventDefault();

    if (!selectedChallenge || !flagInput) {
      showMessage('Please select a challenge and enter a flag', 'error');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          challenge_id: parseInt(selectedChallenge),
          flag: flagInput
        })
      });

      const data = await res.json();

      if (res.ok) {
        showMessage(`Correct! +${data.points} points`, 'success');
        setFlagInput('');
        setSelectedChallenge('');
        fetchData();
      } else {
        showMessage(data.error || 'Incorrect flag', 'error');
      }
    } catch (error) {
      showMessage('Network error', 'error');
    }
  };

  const showMessage = (msg, type) => {
    setMessage({ text: msg, type });
    setTimeout(() => setMessage(''), 3000);
  };

  // Download CSV function
  const handleDownloadCSV = async () => {
    try {
      const res = await fetch(`${API_URL}/admin/export-csv`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'ctf-submissions.csv';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        showMessage('CSV downloaded successfully!', 'success');
      }
    } catch (error) {
      showMessage('Error downloading CSV', 'error');
    }
  };

  // Download leaderboard CSV
  const handleDownloadLeaderboardCSV = async () => {
    try {
      const res = await fetch(`${API_URL}/admin/export-leaderboard-csv`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'ctf-leaderboard.csv';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        showMessage('Leaderboard CSV downloaded successfully!', 'success');
      }
    } catch (error) {
      showMessage('Error downloading leaderboard CSV', 'error');
    }
  };

  // Download JSON function
  const handleDownloadJSON = async () => {
    try {
      const res = await fetch(`${API_URL}/admin/export-json`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        const data = await res.json();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'ctf-statistics.json';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        showMessage('JSON downloaded successfully!', 'success');
      }
    } catch (error) {
      showMessage('Error downloading JSON', 'error');
    }
  };

  // Format milliseconds to readable time
  const formatTimestamp = (isoString) => {
    if (!isoString) return 'N/A';
    const date = new Date(isoString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3,
      hour12: false
    });
  };

  // Get team color for graphs
  const getTeamColor = (index) => {
    const colors = [
      '#3B82F6', // Blue
      '#10B981', // Green
      '#F59E0B', // Amber
      '#8B5CF6', // Purple
      '#EC4899', // Pink
      '#14B8A6', // Teal
      '#F97316', // Orange
      '#6366F1', // Indigo
    ];
    return colors[index % colors.length];
  };

  // Generate progress data from submission details
  const generateProgressData = () => {
    if (submissionDetails.length === 0) {
      // Generate sample data if no submissions yet
      const times = ['Start', '15min', '30min', '45min', '1hr', '1.5hr', '2hr'];
      return times.map((time, idx) => {
        const data = { time };
        teams.forEach(team => {
          data[team.team_name] = Math.floor((team.score / teams.length) * (idx + 1) * Math.random());
        });
        return data;
      });
    }

    // Build actual progress from submissions
    const progressMap = new Map();
    const teamScores = new Map();
    
    // Initialize team scores
    teams.forEach(team => {
      teamScores.set(team.team_name, 0);
    });

    // Add starting point
    progressMap.set('Start', { time: 'Start', ...Object.fromEntries(teamScores) });

    // Process each submission chronologically
    submissionDetails.forEach((submission, index) => {
      const currentScore = teamScores.get(submission.team_name) || 0;
      teamScores.set(submission.team_name, currentScore + submission.points);

      // Create snapshot every few submissions or on last submission
      if (index % 3 === 0 || index === submissionDetails.length - 1) {
        const timeLabel = new Date(submission.submitted_at).toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit'
        });
        
        progressMap.set(timeLabel, {
          time: timeLabel,
          ...Object.fromEntries(teamScores)
        });
      }
    });

    return Array.from(progressMap.values());
  };

  // Format time ago
  const timeAgo = (dateString) => {
    if (!dateString) return 'Never';
    const date = new Date(dateString);
    const seconds = Math.floor((new Date() - date) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
  };

  // Login Screen
  if (!token) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-orange-900 to-red-900 text-white flex items-center justify-center p-4">
        <div className="bg-gray-800 rounded-xl shadow-2xl p-8 w-full max-w-md border-2 border-orange-500">
          <div className="text-center mb-8">
            {/* Zayed University Logo */}
            <div className="flex justify-center mb-4">
              <div className="bg-white rounded-lg p-3 shadow-lg">
                <img 
                  src="/zu-logo.png" 
                  alt="Zayed University Logo" 
                  className="w-20 h-20 object-contain"
                  onError={(e) => {
                    // Fallback if logo not found
                    e.target.style.display = 'none';
                    e.target.parentElement.innerHTML = '<div class="w-20 h-20 flex items-center justify-center text-2xl font-bold text-yellow-600">ZU</div>';
                  }}
                />
              </div>
            </div>
            <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-yellow-400 via-orange-500 to-red-600 bg-clip-text text-transparent">
              Dubai Run CTF 2025
            </h1>
            <p className="text-yellow-400 font-semibold">Zayed University</p>
            <p className="text-sm text-gray-400">SEC 432 - College of Technological Innovation</p>
          </div>

          <div className="flex gap-2 mb-6">
            <button
              onClick={() => setIsLoginAdmin(false)}
              className={`flex-1 py-2 px-4 rounded-lg font-semibold transition-all ${
                !isLoginAdmin ? 'bg-gradient-to-r from-orange-500 to-red-600' : 'bg-gray-700 hover:bg-gray-600'
              }`}
            >
              <UserCircle className="inline w-5 h-5 mr-2" />
              Team
            </button>
            <button
              onClick={() => setIsLoginAdmin(true)}
              className={`flex-1 py-2 px-4 rounded-lg font-semibold transition-all ${
                isLoginAdmin ? 'bg-gradient-to-r from-orange-500 to-red-600' : 'bg-gray-700 hover:bg-gray-600'
              }`}
            >
              <Lock className="inline w-5 h-5 mr-2" />
              Admin
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                {isLoginAdmin ? 'Username' : 'Team Name'}
              </label>
              <input
                type="text"
                value={loginForm.username}
                onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Password</label>
              <input
                type="password"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            {loginError && (
              <div className="bg-red-600 text-white p-3 rounded-lg text-sm">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white font-semibold py-3 rounded-lg transition-all"
            >
              Login
            </button>
          </form>

          {isLoginAdmin && (
            <p className="text-xs text-gray-500 text-center mt-4">
              Default admins: Instructor/admin or Admin/admin123
            </p>
          )}
          {!isLoginAdmin && (
            <p className="text-xs text-gray-500 text-center mt-4">
              Default teams: Falcon_Hunt/student or Eagles_Eye/student
            </p>
          )}
        </div>
      </div>
    );
  }

  // Main Application
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-orange-900 to-red-900 text-white p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-4">
            {/* Zayed University Logo */}
            <div className="bg-white rounded-lg p-3 shadow-lg">
              <img 
                src="/zu-logo.png" 
                alt="Zayed University Logo" 
                className="w-[60px] h-[60px] object-contain"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentElement.innerHTML = '<div class="w-[60px] h-[60px] flex items-center justify-center text-xl font-bold text-yellow-600">ZU</div>';
                }}
              />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-yellow-400 via-orange-500 to-red-600 bg-clip-text text-transparent">
                Dubai Run CTF Challenge 2025
              </h1>
              <p className="text-yellow-400 font-semibold">Zayed University - SEC 432</p>
              <p className="text-sm text-gray-400">College of Technological Innovation</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>

        {/* User Info Bar */}
        <div className="bg-gradient-to-r from-orange-900 to-red-900 rounded-lg p-4 mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-yellow-400" />
            <div>
              <p className="text-white font-semibold">
                {user?.team_name || user?.username}
                {user?.isAdmin && <span className="ml-2 bg-yellow-500 text-gray-900 px-2 py-0.5 rounded text-xs font-bold">ADMIN</span>}
              </p>
              <p className="text-orange-200 text-xs">Dubai Run CTF Competition</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-orange-200 text-xs">Powered by</p>
            <p className="text-white font-semibold">Zayed University CTI</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex justify-center mb-8 gap-4 flex-wrap">
          <button
            onClick={() => setActiveTab('leaderboard')}
            className={`px-6 py-3 rounded-lg font-semibold transition-all ${
              activeTab === 'leaderboard'
                ? 'bg-gradient-to-r from-orange-500 to-red-600 text-white shadow-lg'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            <Trophy className="inline w-5 h-5 mr-2" />
            Leaderboard
          </button>

          <button
            onClick={() => setActiveTab('challenges')}
            className={`px-6 py-3 rounded-lg font-semibold transition-all ${
              activeTab === 'challenges'
                ? 'bg-gradient-to-r from-orange-500 to-red-600 text-white shadow-lg'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            <Flag className="inline w-5 h-5 mr-2" />
            Challenges
          </button>

          {!user?.isAdmin && (
            <button
              onClick={() => setActiveTab('submit')}
              className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                activeTab === 'submit'
                  ? 'bg-gradient-to-r from-orange-500 to-red-600 text-white shadow-lg'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              <Flag className="inline w-5 h-5 mr-2" />
              Submit Flag
            </button>
          )}

          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-6 py-3 rounded-lg font-semibold transition-all ${
              activeTab === 'analytics'
                ? 'bg-gradient-to-r from-orange-500 to-red-600 text-white shadow-lg'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            <TrendingUp className="inline w-5 h-5 mr-2" />
            Analytics
          </button>

          {user?.isAdmin && (
            <button
              onClick={() => setActiveTab('statistics')}
              className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                activeTab === 'statistics'
                  ? 'bg-gradient-to-r from-orange-500 to-red-600 text-white shadow-lg'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              <TrendingUp className="inline w-5 h-5 mr-2" />
              Detailed Stats
            </button>
          )}

          {user?.isAdmin && (
            <button
              onClick={() => setActiveTab('admin')}
              className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                activeTab === 'admin'
                  ? 'bg-gradient-to-r from-orange-500 to-red-600 text-white shadow-lg'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              <Settings className="inline w-5 h-5 mr-2" />
              Admin
            </button>
          )}
        </div>

        {/* Message Display */}
        {message && (
          <div className={`mb-4 p-4 rounded-lg text-center ${
            message.type === 'success' ? 'bg-green-600' : 'bg-red-600'
          }`}>
            {message.text}
          </div>
        )}

        {/* Leaderboard Tab */}
        {activeTab === 'leaderboard' && (
          <div className="space-y-6">
            {/* Score Progress Graph */}
            <div className="bg-gray-800 rounded-xl shadow-2xl p-6">
              <h2 className="text-3xl font-bold mb-6 flex items-center">
                <TrendingUp className="mr-3 text-yellow-400" />
                Team Progress Over Time
              </h2>
              {teams.length > 0 ? (
                <ResponsiveContainer width="100%" height={350}>
                  <LineChart data={generateProgressData()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis 
                      dataKey="time" 
                      stroke="#9ca3af"
                      label={{ value: 'Time', position: 'insideBottom', offset: -5, fill: '#9ca3af' }}
                    />
                    <YAxis 
                      stroke="#9ca3af"
                      label={{ value: 'Score', angle: -90, position: 'insideLeft', fill: '#9ca3af' }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#1f2937', 
                        border: '1px solid #374151',
                        borderRadius: '8px'
                      }}
                      labelStyle={{ color: '#f3f4f6' }}
                    />
                    <Legend 
                      wrapperStyle={{ paddingTop: '20px' }}
                      iconType="line"
                    />
                    {teams.slice(0, 5).map((team, index) => (
                      <Line
                        key={team.id}
                        type="monotone"
                        dataKey={team.team_name}
                        stroke={getTeamColor(index)}
                        strokeWidth={3}
                        dot={{ r: 4 }}
                        activeDot={{ r: 6 }}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center text-gray-500 py-8">
                  No team data available yet
                </div>
              )}
              <div className="mt-4 text-sm text-gray-400 text-center">
                Real-time score progression showing competitive dynamics
              </div>
            </div>

            {/* Team Rankings Table */}
            <div className="bg-gray-800 rounded-xl shadow-2xl p-6">
              <h2 className="text-3xl font-bold mb-6 flex items-center">
                <Award className="mr-3 text-yellow-400" />
                Current Standings
              </h2>
              {teams.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart 
                    data={teams}
                    layout="vertical"
                    margin={{ top: 5, right: 30, left: 120, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis type="number" stroke="#9ca3af" />
                    <YAxis 
                      dataKey="team_name" 
                      type="category" 
                      stroke="#9ca3af"
                      width={100}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#1f2937', 
                        border: '1px solid #374151',
                        borderRadius: '8px'
                      }}
                      formatter={(value) => [`${value} points`, 'Score']}
                    />
                    <Bar 
                      dataKey="score" 
                      fill="#F59E0B"
                      radius={[0, 8, 8, 0]}
                      label={{ position: 'right', fill: '#fff', fontSize: 14, fontWeight: 'bold' }}
                    >
                      {teams.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={getTeamColor(index)} 
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center text-gray-500 py-8">
                  No team data available
                </div>
              )}
            </div>

            {/* Detailed Rankings Table */}
            <div className="bg-gray-800 rounded-xl shadow-2xl p-6">
              <h2 className="text-3xl font-bold mb-6 flex items-center">
                <Trophy className="mr-3 text-yellow-400" />
                Detailed Rankings
              </h2>
              <div className="space-y-4">
              {teams.map((team, index) => (
                <div
                  key={team.id}
                  className="bg-gray-700 rounded-lg p-6 hover:bg-gray-650 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`text-3xl font-bold ${
                        index === 0 ? 'text-yellow-400' :
                        index === 1 ? 'text-gray-300' :
                        index === 2 ? 'text-orange-400' :
                        'text-gray-500'
                      }`}>
                        #{index + 1}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <Users className="w-5 h-5 text-gray-400" />
                          <h3 className="text-xl font-semibold">{team.team_name}</h3>
                        </div>
                        <div className="text-sm text-gray-400 mt-1">
                          {team.solves} challenges solved • Last solve: {timeAgo(team.last_solve)}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-3xl font-bold text-blue-400">
                        {team.score}
                      </div>
                      <div className="text-sm text-gray-400">points</div>
                    </div>
                  </div>
                </div>
              ))}
              {teams.length === 0 && (
                <div className="text-center text-gray-500 py-8">
                  No teams yet. Admin should create teams to start!
                </div>
              )}
            </div>
          </div>
          </div>
        )}

        {/* Challenges Tab */}
        {activeTab === 'challenges' && (
          <div className="bg-gray-800 rounded-xl shadow-2xl p-6">
            <h2 className="text-3xl font-bold mb-6">Available Challenges</h2>
            {!user?.isAdmin && solvedChallenges.length > 0 && (
              <div className="mb-6 bg-green-900 border border-green-600 rounded-lg p-4">
                <h3 className="font-semibold mb-2">Your Solved Challenges: {solvedChallenges.length}</h3>
                <div className="flex flex-wrap gap-2">
                  {solvedChallenges.map(solve => (
                    <span key={solve.id} className="bg-green-700 px-3 py-1 rounded-full text-sm">
                      {solve.name} (+{solve.points})
                    </span>
                  ))}
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {challenges.map(challenge => {
                const isSolved = !user?.isAdmin && solvedChallenges.some(s => s.id === challenge.id);
                return (
                  <div
                    key={challenge.id}
                    className={`bg-gray-700 rounded-lg p-5 transition-all ${
                      isSolved ? 'opacity-60 border-2 border-green-500' : 'hover:bg-gray-650'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <h3 className="text-xl font-semibold flex items-center gap-2">
                          {challenge.name}
                          {isSolved && <span className="text-green-400 text-sm">✓ SOLVED</span>}
                        </h3>
                        {challenge.description && (
                          <p className="text-sm text-gray-400 mt-2">{challenge.description}</p>
                        )}
                        <div className="flex gap-2 mt-3">
                          <span className={`inline-block px-3 py-1 rounded-full text-sm ${
                            challenge.category === 'Web' ? 'bg-blue-600' :
                            challenge.category === 'Pwn' ? 'bg-red-600' :
                            challenge.category === 'Crypto' ? 'bg-purple-600' :
                            challenge.category === 'Reverse' ? 'bg-green-600' :
                            challenge.category === 'Forensics' ? 'bg-yellow-600' :
                            'bg-gray-600'
                          }`}>
                            {challenge.category}
                          </span>
                          <span className={`inline-block px-3 py-1 rounded-full text-sm ${
                            challenge.difficulty === 'Easy' ? 'bg-green-700' :
                            challenge.difficulty === 'Medium' ? 'bg-yellow-700' :
                            'bg-red-700'
                          }`}>
                            {challenge.difficulty}
                          </span>
                        </div>
                        {user?.isAdmin && (
                          <div className="mt-3 p-2 bg-gray-800 rounded text-xs font-mono">
                            Flag: {challenge.flag}
                          </div>
                        )}
                      </div>
                      <div className="text-right ml-4">
                        <div className="text-2xl font-bold text-yellow-400">
                          {challenge.points}
                        </div>
                        <div className="text-xs text-gray-400">points</div>
                        <div className="text-xs text-gray-500 mt-1">
                          {challenge.solves} solves
                        </div>
                      </div>
                    </div>
                    {user?.isAdmin && (
                      <button
                        onClick={() => handleDeleteChallenge(challenge.id)}
                        className="mt-3 w-full bg-red-600 hover:bg-red-700 px-4 py-2 rounded text-sm"
                      >
                        Delete Challenge
                      </button>
                    )}
                  </div>
                );
              })}
              {challenges.length === 0 && (
                <div className="col-span-2 text-center text-gray-500 py-8">
                  No challenges available yet.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Submit Flag Tab (Students only) */}
        {activeTab === 'submit' && !user?.isAdmin && (
          <div className="bg-gray-800 rounded-xl shadow-2xl p-6">
            <h2 className="text-3xl font-bold mb-6 flex items-center">
              <Flag className="mr-3 text-green-400" />
              Submit Flag
            </h2>
            <form onSubmit={handleFlagSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Select Challenge</label>
                <select
                  value={selectedChallenge}
                  onChange={(e) => setSelectedChallenge(e.target.value)}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Choose a challenge...</option>
                  {challenges
                    .filter(c => !solvedChallenges.some(s => s.id === c.id))
                    .map(challenge => (
                      <option key={challenge.id} value={challenge.id}>
                        {challenge.name} - {challenge.category} ({challenge.points} pts)
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Flag</label>
                <input
                  type="text"
                  value={flagInput}
                  onChange={(e) => setFlagInput(e.target.value)}
                  placeholder="CTF{...}"
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition-all"
              >
                Submit Flag
              </button>
            </form>
          </div>
        )}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            {/* Team Performance Comparison */}
            <div className="bg-gray-800 rounded-xl shadow-2xl p-6">
              <h2 className="text-2xl font-bold mb-6">Team Performance Comparison</h2>
              {teams.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={teams}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="team_name" stroke="#9ca3af" angle={-45} textAnchor="end" height={100} />
                    <YAxis stroke="#9ca3af" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
                    />
                    <Legend />
                    <Bar dataKey="score" fill="#F59E0B" name="Total Score" radius={[8, 8, 0, 0]}>
                      {teams.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={getTeamColor(index)} />
                      ))}
                    </Bar>
                    <Bar dataKey="solves" fill="#10B981" name="Challenges Solved" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center text-gray-500 py-8">
                  No team data available yet
                </div>
              )}
            </div>

            {/* Category Statistics */}
            <div className="bg-gray-800 rounded-xl shadow-2xl p-6">
              <h2 className="text-2xl font-bold mb-6">Category Statistics</h2>
              {categoryStats.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={categoryStats}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="category" stroke="#9ca3af" />
                    <YAxis stroke="#9ca3af" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
                    />
                    <Legend />
                    <Bar dataKey="total_solves" fill="#3b82f6" name="Total Solves" />
                    <Bar dataKey="total_challenges" fill="#10b981" name="Total Challenges" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center text-gray-500 py-8">
                  No data available yet
                </div>
              )}
            </div>

            <div className="bg-gray-800 rounded-xl shadow-2xl p-6">
              <h2 className="text-2xl font-bold mb-6">Quick Stats</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-gray-700 rounded-lg p-4 text-center">
                  <div className="text-3xl font-bold text-blue-400">{teams.length}</div>
                  <div className="text-sm text-gray-400">Teams</div>
                </div>
                <div className="bg-gray-700 rounded-lg p-4 text-center">
                  <div className="text-3xl font-bold text-green-400">{challenges.length}</div>
                  <div className="text-sm text-gray-400">Challenges</div>
                </div>
                <div className="bg-gray-700 rounded-lg p-4 text-center">
                  <div className="text-3xl font-bold text-purple-400">
                    {challenges.reduce((sum, c) => sum + c.solves, 0)}
                  </div>
                  <div className="text-sm text-gray-400">Total Solves</div>
                </div>
                <div className="bg-gray-700 rounded-lg p-4 text-center">
                  <div className="text-3xl font-bold text-yellow-400">
                    {challenges.reduce((sum, c) => sum + c.points, 0)}
                  </div>
                  <div className="text-sm text-gray-400">Total Points</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Detailed Statistics Tab (Admin only) */}
        {activeTab === 'statistics' && user?.isAdmin && (
          <div className="space-y-6">
            {/* Download Buttons */}
            <div className="bg-gray-800 rounded-xl shadow-2xl p-6">
              <h2 className="text-2xl font-bold mb-4">Export Data</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  onClick={handleDownloadCSV}
                  className="bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg transition-all flex items-center justify-center gap-2"
                >
                  <TrendingUp className="w-5 h-5" />
                  Download Submissions CSV
                </button>
                <button
                  onClick={handleDownloadLeaderboardCSV}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-all flex items-center justify-center gap-2"
                >
                  <Trophy className="w-5 h-5" />
                  Download Leaderboard CSV
                </button>
                <button
                  onClick={handleDownloadJSON}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-6 rounded-lg transition-all flex items-center justify-center gap-2"
                >
                  <TrendingUp className="w-5 h-5" />
                  Download Full JSON
                </button>
              </div>
              <p className="text-sm text-gray-400 mt-4">
                Download detailed statistics for further analysis. CSV files can be opened in Excel or Google Sheets.
              </p>
            </div>

            {/* Submission Timeline */}
            <div className="bg-gray-800 rounded-xl shadow-2xl p-6">
              <h2 className="text-2xl font-bold mb-4">Submission Timeline (Exact Times)</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-gray-700">
                    <tr>
                      <th className="px-4 py-3">#</th>
                      <th className="px-4 py-3">Team</th>
                      <th className="px-4 py-3">Challenge</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Points</th>
                      <th className="px-4 py-3">Submitted At (Milliseconds)</th>
                      <th className="px-4 py-3">Timestamp (ms)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {submissionDetails.length > 0 ? (
                      submissionDetails.map((submission, index) => (
                        <tr key={submission.id} className="border-t border-gray-700 hover:bg-gray-750">
                          <td className="px-4 py-3">{index + 1}</td>
                          <td className="px-4 py-3 font-semibold">{submission.team_name}</td>
                          <td className="px-4 py-3">{submission.challenge_name}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded text-xs ${
                              submission.category === 'Web' ? 'bg-blue-600' :
                              submission.category === 'Pwn' ? 'bg-red-600' :
                              submission.category === 'Crypto' ? 'bg-purple-600' :
                              submission.category === 'Reverse' ? 'bg-green-600' :
                              'bg-yellow-600'
                            }`}>
                              {submission.category}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-yellow-400 font-bold">+{submission.points}</td>
                          <td className="px-4 py-3 font-mono text-sm">{formatTimestamp(submission.submitted_at)}</td>
                          <td className="px-4 py-3 font-mono text-xs text-gray-400">{submission.submission_time_ms}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" className="px-4 py-8 text-center text-gray-500">
                          No submissions yet
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Team-by-Team Statistics */}
            <div className="bg-gray-800 rounded-xl shadow-2xl p-6">
              <h2 className="text-2xl font-bold mb-4">Team Submission Statistics</h2>
              <div className="space-y-4">
                {teams.map(team => {
                  const teamSubmissions = submissionDetails.filter(s => s.team_name === team.team_name);
                  return (
                    <div key={team.id} className="bg-gray-700 rounded-lg p-4">
                      <div className="flex justify-between items-center mb-3">
                        <h3 className="text-xl font-semibold">{team.team_name}</h3>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-blue-400">{team.score} pts</div>
                          <div className="text-sm text-gray-400">{teamSubmissions.length} solves</div>
                        </div>
                      </div>
                      {teamSubmissions.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead className="bg-gray-800">
                              <tr>
                                <th className="px-3 py-2 text-left">Challenge</th>
                                <th className="px-3 py-2 text-left">Category</th>
                                <th className="px-3 py-2 text-left">Points</th>
                                <th className="px-3 py-2 text-left">Submitted At</th>
                              </tr>
                            </thead>
                            <tbody>
                              {teamSubmissions.map(submission => (
                                <tr key={submission.id} className="border-t border-gray-600">
                                  <td className="px-3 py-2">{submission.challenge_name}</td>
                                  <td className="px-3 py-2">{submission.category}</td>
                                  <td className="px-3 py-2 text-yellow-400">+{submission.points}</td>
                                  <td className="px-3 py-2 font-mono text-xs">{formatTimestamp(submission.submitted_at)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-gray-500 text-sm">No submissions yet</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Challenge Comparison */}
            <div className="bg-gray-800 rounded-xl shadow-2xl p-6">
              <h2 className="text-2xl font-bold mb-4">Challenge Solve Comparison</h2>
              <div className="space-y-6">
                {challenges.map(challenge => {
                  const challengeSolves = challengeComparison.filter(
                    c => c.challenge_id === challenge.id && c.team_name
                  );
                  return (
                    <div key={challenge.id} className="bg-gray-700 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="text-lg font-semibold">{challenge.name}</h3>
                          <div className="flex gap-2 mt-1">
                            <span className={`px-2 py-1 rounded text-xs ${
                              challenge.category === 'Web' ? 'bg-blue-600' :
                              challenge.category === 'Pwn' ? 'bg-red-600' :
                              challenge.category === 'Crypto' ? 'bg-purple-600' :
                              challenge.category === 'Reverse' ? 'bg-green-600' :
                              'bg-yellow-600'
                            }`}>
                              {challenge.category}
                            </span>
                            <span className={`px-2 py-1 rounded text-xs ${
                              challenge.difficulty === 'Easy' ? 'bg-green-700' :
                              challenge.difficulty === 'Medium' ? 'bg-yellow-700' :
                              'bg-red-700'
                            }`}>
                              {challenge.difficulty}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xl font-bold text-yellow-400">{challenge.points} pts</div>
                          <div className="text-sm text-gray-400">{challengeSolves.length} teams solved</div>
                        </div>
                      </div>
                      {challengeSolves.length > 0 ? (
                        <div className="overflow-x-auto mt-3">
                          <table className="w-full text-sm">
                            <thead className="bg-gray-800">
                              <tr>
                                <th className="px-3 py-2 text-left">Rank</th>
                                <th className="px-3 py-2 text-left">Team</th>
                                <th className="px-3 py-2 text-left">Solved At (with milliseconds)</th>
                                <th className="px-3 py-2 text-left">Timestamp</th>
                              </tr>
                            </thead>
                            <tbody>
                              {challengeSolves.map(solve => (
                                <tr key={solve.team_name} className="border-t border-gray-600">
                                  <td className="px-3 py-2">
                                    <span className={`font-bold ${
                                      solve.solve_rank === 1 ? 'text-yellow-400' :
                                      solve.solve_rank === 2 ? 'text-gray-300' :
                                      solve.solve_rank === 3 ? 'text-orange-400' :
                                      'text-gray-500'
                                    }`}>
                                      #{solve.solve_rank}
                                      {solve.solve_rank === 1 && ' 🥇'}
                                      {solve.solve_rank === 2 && ' 🥈'}
                                      {solve.solve_rank === 3 && ' 🥉'}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2 font-semibold">{solve.team_name}</td>
                                  <td className="px-3 py-2 font-mono text-xs">{formatTimestamp(solve.submitted_at)}</td>
                                  <td className="px-3 py-2 font-mono text-xs text-gray-400">{solve.submission_time_ms}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-gray-500 text-sm mt-2">No teams have solved this challenge yet</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Admin Tab */}
        {activeTab === 'admin' && user?.isAdmin && (
          <div className="space-y-6">
            {/* Create Team */}
            <div className="bg-gray-800 rounded-xl shadow-2xl p-6">
              <h2 className="text-2xl font-bold mb-6">Create New Team</h2>
              <form onSubmit={handleCreateTeam} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Team Name</label>
                    <input
                      type="text"
                      value={teamForm.team_name}
                      onChange={(e) => setTeamForm({ ...teamForm, team_name: e.target.value })}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Password</label>
                    <input
                      type="text"
                      value={teamForm.password}
                      onChange={(e) => setTeamForm({ ...teamForm, password: e.target.value })}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg"
                >
                  Create Team
                </button>
              </form>
            </div>

            {/* Create Challenge */}
            <div className="bg-gray-800 rounded-xl shadow-2xl p-6">
              <h2 className="text-2xl font-bold mb-6">Create New Challenge</h2>
              <form onSubmit={handleCreateChallenge} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Challenge Name</label>
                    <input
                      type="text"
                      value={challengeForm.name}
                      onChange={(e) => setChallengeForm({ ...challengeForm, name: e.target.value })}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Category</label>
                    <select
                      value={challengeForm.category}
                      onChange={(e) => setChallengeForm({ ...challengeForm, category: e.target.value })}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option>Web</option>
                      <option>Pwn</option>
                      <option>Crypto</option>
                      <option>Reverse</option>
                      <option>Forensics</option>
                      <option>Misc</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Points</label>
                    <input
                      type="number"
                      value={challengeForm.points}
                      onChange={(e) => setChallengeForm({ ...challengeForm, points: e.target.value })}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Difficulty</label>
                    <select
                      value={challengeForm.difficulty}
                      onChange={(e) => setChallengeForm({ ...challengeForm, difficulty: e.target.value })}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option>Easy</option>
                      <option>Medium</option>
                      <option>Hard</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Description</label>
                  <textarea
                    value={challengeForm.description}
                    onChange={(e) => setChallengeForm({ ...challengeForm, description: e.target.value })}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows="3"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Flag</label>
                  <input
                    type="text"
                    value={challengeForm.flag}
                    onChange={(e) => setChallengeForm({ ...challengeForm, flag: e.target.value })}
                    placeholder="CTF{...}"
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg"
                >
                  Create Challenge
                </button>
              </form>
            </div>

            {/* Manage Teams */}
            <div className="bg-gray-800 rounded-xl shadow-2xl p-6">
              <h2 className="text-2xl font-bold mb-6">Manage Teams</h2>
              <div className="space-y-3">
                {teams.map(team => (
                  <div key={team.id} className="bg-gray-700 rounded-lg p-4 flex justify-between items-center">
                    <div>
                      <h3 className="font-semibold">{team.team_name}</h3>
                      <p className="text-sm text-gray-400">
                        Score: {team.score} | Solves: {team.solves}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteTeam(team.id)}
                      className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded text-sm"
                    >
                      Delete
                    </button>
                  </div>
                ))}
                {teams.length === 0 && (
                  <div className="text-center text-gray-500 py-4">No teams created yet</div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto mt-12 pt-8 border-t border-gray-700">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-center md:text-left">
          <div>
            <p className="text-gray-400 text-sm">
              © 2025 Zayed University - College of Technological Innovation
            </p>
            <p className="text-gray-500 text-xs mt-1">
              SEC 432 Cybersecurity Course | Dubai Run CTF Competition
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-white rounded p-2">
              <img 
                src="/zu-logo.png" 
                alt="Zayed University Logo" 
                className="w-10 h-10 object-contain"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentElement.innerHTML = '<div class="w-10 h-10 flex items-center justify-center text-sm font-bold text-yellow-600">ZU</div>';
                }}
              />
            </div>
            <div className="text-right">
              <p className="text-gray-300 font-semibold text-sm">Zayed University</p>
              <p className="text-gray-500 text-xs">www.zu.ac.ae</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default CTFPlatform;
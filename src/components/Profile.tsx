import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../hifzmate/components/ui/card';
import { Button } from '../../hifzmate/components/ui/button';
import { Input } from '../../hifzmate/components/ui/input';
import { Label } from '../../hifzmate/components/ui/label';
import { Alert, AlertDescription } from '../../hifzmate/components/ui/alert';
import { User, Mail, Calendar, Trophy, Target } from 'lucide-react';
import { toast } from 'sonner';

export default function Profile() {
  const { currentUser, userProfile, updateUserProfile } = useAuth();
  const [name, setName] = useState(userProfile?.name || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) {
      setError('Name cannot be empty');
      return;
    }

    try {
      setError('');
      setLoading(true);
      await updateUserProfile({ name });
      toast.success('Profile updated successfully');
    } catch (err: any) {
      setError(err.message || 'Failed to update profile');
      toast.error('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-slate-900 mb-2">Profile Settings</h2>
        <p className="text-slate-600">Manage your account information</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>Update your profile details</CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  value={currentUser?.email || ''}
                  disabled
                  className="bg-slate-50"
                />
                <p className="text-xs text-slate-500">
                  Email cannot be changed. Contact support if needed.
                </p>
              </div>
              <Button type="submit" disabled={loading}>
                {loading ? 'Updating...' : 'Update Profile'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Statistics</CardTitle>
            <CardDescription>Your memorization achievements</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4 p-4 bg-emerald-50 rounded-lg">
              <Trophy className="w-8 h-8 text-emerald-600" />
              <div>
                <p className="text-sm text-slate-600">Total Ayahs Memorized</p>
                <p className="text-2xl font-bold text-emerald-900">
                  {userProfile?.totalAyahsMemorized || 0}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 bg-blue-50 rounded-lg">
              <Target className="w-8 h-8 text-blue-600" />
              <div>
                <p className="text-sm text-slate-600">Current Streak</p>
                <p className="text-2xl font-bold text-blue-900">
                  {userProfile?.currentStreak || 0} days
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 bg-purple-50 rounded-lg">
              <Trophy className="w-8 h-8 text-purple-600" />
              <div>
                <p className="text-sm text-slate-600">Level</p>
                <p className="text-2xl font-bold text-purple-900">
                  {userProfile?.level || 1}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 bg-orange-50 rounded-lg">
              <Trophy className="w-8 h-8 text-orange-600" />
              <div>
                <p className="text-sm text-slate-600">Experience Points</p>
                <p className="text-2xl font-bold text-orange-900">
                  {userProfile?.xp || 0} XP
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


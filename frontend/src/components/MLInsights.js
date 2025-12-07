import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Card, CardContent, Typography, Grid, Box, CircularProgress } from '@mui/material';
import { PieChart, Pie, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { useAuth } from '../contexts/AuthContext';

const MLInsights = () => {
  const { user } = useAuth();
  const [forecast, setForecast] = useState({ 
    nextWeekExpense: 0, 
    nextMonthExpense: 0, 
    weeklyAccuracy: 0, 
    monthlyAccuracy: 0 
  });
  const [tips, setTips] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [monthlyTrend, setMonthlyTrend] = useState([]);
  const [loading, setLoading] = useState(true);

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

  useEffect(() => {
    if (!user) return;

    const loadML = async () => {
      setLoading(true);
      const token = localStorage.getItem('token');

      // ---------- 1) FORECAST (keep even if others fail) ----------
      try {
        const forecastRes = await axios.get('/api/ml/forecast', {
          headers: { Authorization: `Bearer ${token}` }
        });

        console.log('ML forecast response:', forecastRes.data);

        const fData = forecastRes.data || {};

        if (fData.message === 'Not enough data for prediction.') {
          setForecast({
            nextWeekExpense: 0,
            nextMonthExpense: 0,
            weeklyAccuracy: 0,
            monthlyAccuracy: 0,
          });
        } else {
          // Map the MOST likely key names; adjust if your ML uses different ones
          const nextWeekExpense = Number(
            fData.nextWeekExpense ??
            fData.next_week_expense ??
            fData.weekly_prediction ??
            fData.weeklyExpense ??
            0
          );

          const nextMonthExpense = Number(
            fData.nextMonthExpense ??
            fData.next_month_expense ??
            fData.monthly_prediction ??
            fData.monthlyExpense ??
            0
          );

          const weeklyAccuracy = Number(
            fData.weeklyAccuracy ??
            fData.weekly_accuracy ??
            0
          );

          const monthlyAccuracy = Number(
            fData.monthlyAccuracy ??
            fData.monthly_accuracy ??
            0
          );

          setForecast({
            nextWeekExpense: isNaN(nextWeekExpense) ? 0 : nextWeekExpense,
            nextMonthExpense: isNaN(nextMonthExpense) ? 0 : nextMonthExpense,
            weeklyAccuracy: isNaN(weeklyAccuracy) ? 0 : weeklyAccuracy,
            monthlyAccuracy: isNaN(monthlyAccuracy) ? 0 : monthlyAccuracy,
          });
        }
      } catch (err) {
        console.error('Forecast error:', err);
        // keep defaults (0) if forecast fails
      }

      // ---------- 2) SAVING TIPS (does NOT touch forecast) ----------
      try {
        const tipsRes = await axios.post(
          '/api/ml/saving-tips',
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        console.log('ML saving-tips response:', tipsRes.data);
        const tData = tipsRes.data || {};
        setTips(tData.tips || tData.suggestions || []);
      } catch (err) {
        console.error('Saving-tips error:', err);
        // just clear tips on error, don't reset forecast
        setTips([]);
      }

      // ---------- 3) INSIGHTS FOR CHARTS (does NOT touch forecast) ----------
      try {
        const insightsRes = await axios.get('/api/ml/insights', {
          headers: { Authorization: `Bearer ${token}` }
        });
        console.log('ML insights response:', insightsRes.data);

        const iData = insightsRes.data?.data || {};
        setCategoryData(
          (iData.categoryDistribution || []).map(c => ({
            name: c.name,
            value: Number(c.value) || 0,
          }))
        );
        setMonthlyTrend(
          (iData.spendingPatterns || []).map(m => ({
            month: m.name,
            amount: Number(m.spending) || 0,
          }))
        );
      } catch (err) {
        console.error('Insights error:', err);
        setCategoryData([]);
        setMonthlyTrend([]);
      }

      setLoading(false);
    };

    loadML();
  }, [user]);

  const formatCurrency = (amount) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(Number.isFinite(amount) ? amount : 0);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <div style={{ padding: '1.5rem' }}>
      <Typography variant="h4" gutterBottom>📊 ML Insights</Typography>

      {/* Forecast cards */}
      <Grid container spacing={3} style={{ marginBottom: '2rem' }}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>Next Week Expense</Typography>
              <Typography variant="h5">{formatCurrency(forecast.nextWeekExpense)}</Typography>
              <Typography color="textSecondary">Accuracy: {forecast.weeklyAccuracy || 0}%</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>Next Month Expense</Typography>
              <Typography variant="h5">{formatCurrency(forecast.nextMonthExpense)}</Typography>
              <Typography color="textSecondary">Accuracy: {forecast.monthlyAccuracy || 0}%</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Charts */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Spending by Category</Typography>
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey="value"
                      nameKey="name"
                    >
                      {categoryData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Monthly Trend</Typography>
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer>
                  <BarChart data={monthlyTrend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                    <Legend />
                    <Bar dataKey="amount" name="amount" fill="#8884d8" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Saving tips */}
      {tips.length > 0 && (
        <Card style={{ marginTop: '2rem' }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>💡 Saving Tips</Typography>
            <ul style={{ paddingLeft: '1.5rem' }}>
              {tips.map((t, i) => (
                <li key={i} style={{ marginBottom: '0.5rem' }}>{t}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default MLInsights;

"use client"

import React from 'react';
import { Eye, Clock, Heart, MessageCircle, Star, CheckCircle, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import clsx from 'clsx';

interface VideoMetrics {
  viewCount: number;
  duration: number;
  likeCount: number;
  commentCount: number;
  uploadDate: Date;
  tags?: string;
  isVerified?: boolean;
  userRating?: number;
}

interface QualityIndicatorProps {
  metrics: VideoMetrics;
  compact?: boolean;
  className?: string;
}

const calculateQualityScore = (metrics: VideoMetrics): number => {
  const { viewCount, likeCount, commentCount, duration } = metrics;
  
  // Engagement rate (likes + comments per view)
  const engagementRate = viewCount > 0 ? ((likeCount + commentCount) / viewCount) * 100 : 0;
  
  // Duration bonus (sweet spot around 5-15 minutes)
  const durationBonus = duration >= 300 && duration <= 900 ? 20 : 
                       duration >= 60 && duration <= 1800 ? 10 : 0;
  
  // Base score from engagement
  const baseScore = Math.min(engagementRate * 100, 60);
  
  // View count bonus (logarithmic scale)
  const viewBonus = Math.min(Math.log10(Math.max(viewCount, 1)) * 5, 20);
  
  return Math.min(Math.round(baseScore + durationBonus + viewBonus), 100);
};

const getQualityLabel = (score: number): { label: string; color: string; icon: React.ReactNode } => {
  if (score >= 85) return { 
    label: 'Excellent', 
    color: 'text-emerald-600 bg-emerald-50 border-emerald-200', 
    icon: <CheckCircle className="w-3 h-3" />
  };
  if (score >= 70) return { 
    label: 'Good', 
    color: 'text-blue-600 bg-blue-50 border-blue-200',
    icon: <Star className="w-3 h-3" />
  };
  if (score >= 55) return { 
    label: 'Fair', 
    color: 'text-yellow-600 bg-yellow-50 border-yellow-200',
    icon: <Clock className="w-3 h-3" />
  };
  return { 
    label: 'Basic', 
    color: 'text-gray-600 bg-gray-50 border-gray-200',
    icon: <AlertTriangle className="w-3 h-3" />
  };
};

const formatViewCount = (count: number): string => {
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
  return count.toString();
};

const formatDuration = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  if (mins >= 60) {
    const hours = Math.floor(mins / 60);
    const remainingMins = mins % 60;
    return `${hours}:${remainingMins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export default function DynamicQualityIndicator({ metrics, compact = true, className }: QualityIndicatorProps) {
  const qualityScore = calculateQualityScore(metrics);
  const { label, color, icon } = getQualityLabel(qualityScore);
  
  if (compact) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className={clsx('flex items-center gap-2 text-xs', className)}
      >
        <div className={clsx(
          'flex items-center gap-1 px-2 py-1 rounded-full border text-xs font-medium',
          color
        )}>
          {icon}
          <span>{label}</span>
        </div>
        
        <div className="flex items-center gap-2 text-gray-600">
          <div className="flex items-center gap-1">
            <Eye className="w-3 h-3" />
            <span>{formatViewCount(metrics.viewCount)}</span>
          </div>
          
          <div className="flex items-center gap-1">
            <Heart className="w-3 h-3" />
            <span>{metrics.likeCount}</span>
          </div>
          
          <div className="flex items-center gap-1">
            <MessageCircle className="w-3 h-3" />
            <span>{metrics.commentCount}</span>
          </div>
          
          {metrics.isVerified && (
            <CheckCircle className="w-3 h-3 text-blue-500" title="Verified Content" />
          )}
        </div>
      </motion.div>
    );
  }
  
  // Detailed view for watch page
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={clsx('bg-white rounded-lg shadow-sm border p-4 space-y-3', className)}
    >
      <div className="flex items-center justify-between">
        <div className={clsx(
          'flex items-center gap-2 px-3 py-2 rounded-lg border font-medium',
          color
        )}>
          {icon}
          <span>{label} Quality</span>
          <span className="text-sm opacity-75">({qualityScore}/100)</span>
        </div>
        
        {metrics.isVerified && (
          <div className="flex items-center gap-1 text-blue-600 text-sm">
            <CheckCircle className="w-4 h-4" />
            <span>Verified</span>
          </div>
        )}
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-gray-500" />
          <div>
            <div className="font-medium">{formatViewCount(metrics.viewCount)}</div>
            <div className="text-xs text-gray-500">views</div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Heart className="w-4 h-4 text-gray-500" />
          <div>
            <div className="font-medium">{metrics.likeCount}</div>
            <div className="text-xs text-gray-500">likes</div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <MessageCircle className="w-4 h-4 text-gray-500" />
          <div>
            <div className="font-medium">{metrics.commentCount}</div>
            <div className="text-xs text-gray-500">comments</div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-gray-500" />
          <div>
            <div className="font-medium">{formatDuration(metrics.duration)}</div>
            <div className="text-xs text-gray-500">duration</div>
          </div>
        </div>
      </div>
      
      {metrics.tags && (
        <div className="flex flex-wrap gap-1">
          {metrics.tags.split(',').slice(0, 3).map((tag, index) => (
            <span key={index} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
              {tag.trim()}
            </span>
          ))}
        </div>
      )}
    </motion.div>
  );
}
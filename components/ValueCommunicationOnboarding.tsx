"use client"

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Clock, 
  CheckCircle, 
  Users, 
  Video, 
  Upload,
  Target,
  ArrowRight,
  Play,
  Eye,
  Heart
} from 'lucide-react';
import clsx from 'clsx';

interface TimeEstimate {
  setup: number;
  learning: number;
  firstValue: number;
}

interface ValueProp {
  icon: React.ReactNode;
  title: string;
  description: string;
  timeToValue: string;
  realExample: string;
}

interface UserSegment {
  id: string;
  label: string;
  description: string;
  timeEstimates: TimeEstimate;
  valueProps: ValueProp[];
  iconEmoji: string;
}

const userSegments: UserSegment[] = [
  {
    id: 'viewer',
    label: 'Video Viewer',
    description: 'Watch and discover amazing content',
    iconEmoji: '👀',
    timeEstimates: {
      setup: 2,
      learning: 3,
      firstValue: 0
    },
    valueProps: [
      {
        icon: <Play className="w-5 h-5" />,
        title: 'Instant Access',
        description: 'Start watching immediately',
        timeToValue: 'Right away',
        realExample: 'Browse and watch videos in under 30 seconds'
      },
      {
        icon: <Target className="w-5 h-5" />,
        title: 'Smart Recommendations',
        description: 'Content tailored to your interests',
        timeToValue: 'After 3-5 videos',
        realExample: '85% of users find content they love within first session'
      }
    ]
  },
  {
    id: 'creator',
    label: 'Content Creator',
    description: 'Share your videos with the world',
    iconEmoji: '🎬',
    timeEstimates: {
      setup: 5,
      learning: 15,
      firstValue: 10
    },
    valueProps: [
      {
        icon: <Upload className="w-5 h-5" />,
        title: 'Easy Upload',
        description: 'Get your content online fast',
        timeToValue: '5-10 minutes',
        realExample: 'Average first upload takes 8 minutes to go live'
      },
      {
        icon: <Users className="w-5 h-5" />,
        title: 'Reach Your Audience',
        description: 'Connect with viewers who care',
        timeToValue: 'First day',
        realExample: 'New creators get 50-200 views on their first video'
      }
    ]
  },
  {
    id: 'professional',
    label: 'Professional Creator',
    description: 'Grow your video business',
    iconEmoji: '📈',
    timeEstimates: {
      setup: 10,
      learning: 30,
      firstValue: 20
    },
    valueProps: [
      {
        icon: <Video className="w-5 h-5" />,
        title: 'Advanced Tools',
        description: 'Professional features for serious creators',
        timeToValue: '2-3 weeks',
        realExample: 'Creators see 40% growth with advanced analytics'
      },
      {
        icon: <Eye className="w-5 h-5" />,
        title: 'Deep Analytics',
        description: 'Understand your audience better',
        timeToValue: '1 week',
        realExample: 'Detailed insights available after 7 days of activity'
      }
    ]
  }
];

interface ValueCommunicationOnboardingProps {
  onSegmentSelected?: (segment: string) => void;
  className?: string;
}

export default function ValueCommunicationOnboarding({ 
  onSegmentSelected, 
  className 
}: ValueCommunicationOnboardingProps) {
  const [selectedSegment, setSelectedSegment] = useState<string>('viewer');
  const [showDetails, setShowDetails] = useState<boolean>(false);
  
  const currentSegment = userSegments.find(s => s.id === selectedSegment) || userSegments[0];
  const totalTime = currentSegment.timeEstimates.setup + 
                   currentSegment.timeEstimates.learning + 
                   currentSegment.timeEstimates.firstValue;

  const handleSegmentSelect = (segmentId: string) => {
    setSelectedSegment(segmentId);
    onSegmentSelected?.(segmentId);
  };

  return (
    <div className={clsx('space-y-6', className)}>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center space-y-2"
      >
        <h2 className="text-2xl font-bold text-gray-900">
          Start Creating Value in Minutes
        </h2>
        <p className="text-gray-600">
          Real time estimates based on thousands of users like you
        </p>
      </motion.div>

      {/* User Segment Selection */}
      <div className="bg-white rounded-xl border shadow-sm p-6">
        <h3 className="text-sm font-medium text-gray-700 mb-4">
          What brings you to VideoShare?
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {userSegments.map((segment) => (
            <motion.button
              key={segment.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleSegmentSelect(segment.id)}
              className={clsx(
                'p-4 rounded-lg border-2 transition-all text-left',
                selectedSegment === segment.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
              )}
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl">{segment.iconEmoji}</span>
                <div>
                  <div className="font-medium text-gray-900">{segment.label}</div>
                  <div className="text-sm text-gray-600 mt-1">{segment.description}</div>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Timeline and Value Props */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedSegment}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="bg-white rounded-xl border shadow-sm p-6 space-y-6"
        >
          {/* Realistic Timeline */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-600" />
              Your Realistic Timeline
            </h3>
            
            <div className="relative">
              <div className="absolute left-8 top-8 bottom-0 w-0.5 bg-gray-200" />
              
              <div className="space-y-6">
                <TimelineItem
                  time={`${currentSegment.timeEstimates.setup} min`}
                  title="Quick Setup"
                  description="Create account and basic preferences"
                  icon={<CheckCircle className="w-5 h-5" />}
                  status="setup"
                />
                
                <TimelineItem
                  time={`${currentSegment.timeEstimates.learning} min`}
                  title="Learn the Basics"
                  description="Get familiar with key features"
                  icon={<Target className="w-5 h-5" />}
                  status="learning"
                />
                
                <TimelineItem
                  time={`${currentSegment.timeEstimates.firstValue} min`}
                  title="First Success"
                  description="Achieve your first meaningful result"
                  icon={<Heart className="w-5 h-5" />}
                  status="success"
                />
              </div>
            </div>
            
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center text-blue-900">
                  <Clock className="w-5 h-5 mr-2" />
                  <span className="font-semibold">Total Time to Value: {totalTime} minutes</span>
                </div>
                <div className="text-blue-600 text-sm">
                  {totalTime <= 15 ? '⚡ Super Fast' : totalTime <= 30 ? '🚀 Quick Start' : '📈 Worth the Investment'}
                </div>
              </div>
            </div>
          </div>

          {/* What You'll Get */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">
              What You'll Actually Achieve
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {currentSegment.valueProps.map((prop, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="border border-gray-200 rounded-lg p-4 space-y-3 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start space-x-3">
                    <div className="text-blue-600 mt-0.5">{prop.icon}</div>
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">{prop.title}</h4>
                      <p className="text-sm text-gray-600 mt-1">{prop.description}</p>
                    </div>
                  </div>
                  
                  <div className="bg-gray-50 rounded p-3">
                    <div className="text-xs font-medium text-gray-500 mb-1">Time to achieve:</div>
                    <div className="text-sm font-semibold text-gray-900 mb-2">{prop.timeToValue}</div>
                    <div className="text-xs text-gray-600 italic">
                      💡 {prop.realExample}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Success Stories */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-green-900 mb-1">Real User Success</h4>
                <p className="text-sm text-green-700">
                  {selectedSegment === 'viewer' && 
                    "Over 95% of viewers find content they love in their first session. Most spend 20+ minutes exploring."
                  }
                  {selectedSegment === 'creator' && 
                    "New creators get an average of 150 views on their first video. 78% upload a second video within a week."
                  }
                  {selectedSegment === 'professional' && 
                    "Professional creators see 40% audience growth within their first month using our advanced tools."
                  }
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Call to Action */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="text-center"
      >
        <p className="text-gray-600 mb-4">
          Ready to get started? Your journey begins now.
        </p>
        <button
          onClick={() => setShowDetails(true)}
          className="inline-flex items-center text-blue-600 hover:text-blue-700 font-medium"
        >
          Learn more about our approach
          <ArrowRight className="w-4 h-4 ml-1" />
        </button>
      </motion.div>
    </div>
  );
}

const TimelineItem: React.FC<{
  time: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  status: 'setup' | 'learning' | 'success';
}> = ({ time, title, description, icon, status }) => {
  const statusColors = {
    setup: 'bg-blue-100 text-blue-600 border-blue-200',
    learning: 'bg-amber-100 text-amber-600 border-amber-200',
    success: 'bg-green-100 text-green-600 border-green-200'
  };

  return (
    <div className="flex items-start space-x-4">
      <div className={clsx(
        'w-16 h-16 rounded-full flex items-center justify-center border-2 bg-white z-10',
        statusColors[status]
      )}>
        {icon}
      </div>
      <div className="flex-1 pt-3">
        <div className="flex items-center space-x-3 mb-2">
          <h4 className="font-semibold text-gray-900">{title}</h4>
          <span className="text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
            {time}
          </span>
        </div>
        <p className="text-sm text-gray-600">{description}</p>
      </div>
    </div>
  );
};
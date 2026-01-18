import { useEffect, useRef, useCallback } from 'react';
import { getProcessingJobs, updateExtractionJob } from '../services/extractionJobService';
import { checkJobProgress, fetchJobResults, processExtractionResults } from '../services/profileExtractionService';
import { uploadProfileImage } from '../services/r2StorageService';

const POLL_INTERVAL = 30000;
const MAX_JOB_AGE_HOURS = 24;

export function useExtractionPoller(onProfileUpdated?: (profileId: string) => void) {
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isPollingRef = useRef(false);

  const pollJobs = useCallback(async () => {
    if (isPollingRef.current) return;
    
    try {
      isPollingRef.current = true;
      
      const processingJobs = await getProcessingJobs();
      
      if (processingJobs.length === 0) {
        return;
      }

      for (const job of processingJobs) {
        if (!job.snapshot_id) {
          const jobAge = job.created_at 
            ? (Date.now() - new Date(job.created_at).getTime()) / (1000 * 60 * 60)
            : 0;
          
          if (jobAge > MAX_JOB_AGE_HOURS) {
            await updateExtractionJob(job.id, {
              status: 'failed',
              error_message: 'Job timed out - no snapshot ID received',
              completed_at: new Date().toISOString()
            });
          }
          continue;
        }

        try {
          const progress = await checkJobProgress(job.snapshot_id);
          
          if (progress.status === 'ready') {
            const results = await fetchJobResults(job.snapshot_id, job.profile_id);
            
            const success = await processExtractionResults(job, results, uploadProfileImage);
            
            if (success && onProfileUpdated) {
              onProfileUpdated(job.profile_id);
            }
          } else if (progress.status === 'failed') {
            await updateExtractionJob(job.id, {
              status: 'failed',
              error_message: 'Bright Data job failed',
              completed_at: new Date().toISOString()
            });
          }
        } catch (jobError) {
          console.error(`Error processing job ${job.id}:`, jobError);
          
          const jobAge = job.created_at 
            ? (Date.now() - new Date(job.created_at).getTime()) / (1000 * 60 * 60)
            : 0;
          
          if (jobAge > MAX_JOB_AGE_HOURS) {
            await updateExtractionJob(job.id, {
              status: 'failed',
              error_message: jobError instanceof Error ? jobError.message : 'Unknown error - job timed out',
              completed_at: new Date().toISOString()
            });
          }
        }
      }
    } catch (error) {
      console.error('Error polling extraction jobs:', error);
    } finally {
      isPollingRef.current = false;
    }
  }, [onProfileUpdated]);

  useEffect(() => {
    pollJobs();
    
    pollingRef.current = setInterval(pollJobs, POLL_INTERVAL);

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, [pollJobs]);

  const triggerPoll = useCallback(() => {
    pollJobs();
  }, [pollJobs]);

  return { triggerPoll };
}

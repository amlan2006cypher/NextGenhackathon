'use client';
import {
  Auth,
  signInAnonymously,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { toast } from '@/hooks/use-toast';

/** 
 * Initiate anonymous sign-in (non-blocking). 
 * @param authInstance The Firebase Auth instance.
 * @param onComplete Optional callback executed after the operation finishes (success or failure).
 */
export function initiateAnonymousSignIn(authInstance: Auth, onComplete?: () => void): void {
  signInAnonymously(authInstance)
    .catch((error) => {
      toast({
        variant: "destructive",
        title: "Sign In Failed",
        description: error.message,
      });
    })
    .finally(() => {
      onComplete?.();
    });
}

/** 
 * Initiate email/password sign-up (non-blocking). 
 * @param authInstance The Firebase Auth instance.
 * @param email User email.
 * @param password User password.
 * @param onComplete Optional callback executed after the operation finishes.
 */
export function initiateEmailSignUp(authInstance: Auth, email: string, password: string, onComplete?: () => void): void {
  createUserWithEmailAndPassword(authInstance, email, password)
    .catch((error) => {
      toast({
        variant: "destructive",
        title: "Account Creation Failed",
        description: error.message,
      });
    })
    .finally(() => {
      onComplete?.();
    });
}

/** 
 * Initiate email/password sign-in (non-blocking). 
 * @param authInstance The Firebase Auth instance.
 * @param email User email.
 * @param password User password.
 * @param onComplete Optional callback executed after the operation finishes.
 */
export function initiateEmailSignIn(authInstance: Auth, email: string, password: string, onComplete?: () => void): void {
  signInWithEmailAndPassword(authInstance, email, password)
    .catch((error) => {
      toast({
        variant: "destructive",
        title: "Authentication Failed",
        description: error.message,
      });
    })
    .finally(() => {
      onComplete?.();
    });
}

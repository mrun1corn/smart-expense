import auth from '@react-native-firebase/auth';

export const authService = {
  signIn: (email, password) => {
    return auth().signInWithEmailAndPassword(email, password);
  },

  signUp: (email, password) => {
    return auth().createUserWithEmailAndPassword(email, password);
  },

  signOut: () => {
    return auth().signOut();
  },

  onAuthStateChanged: (callback) => {
    return auth().onAuthStateChanged(callback);
  },
};

import { IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from '@ionic/react';
import ExploreContainer from '../components/ExploreContainer';
import './Tab1.css';
import { useEffect } from 'react';

import { AudioInput, AudioInputConfiguration }  from 'cordova-plugin-audioinput';
declare var audioinput: AudioInput;

const Tab1: React.FC = () => {

  const startCapture = async () => {
    audioinput.start({
      sampleRate: audioinput.SAMPLERATE.CD_AUDIO_44100Hz,
      channels: audioinput.CHANNELS.STEREO,
      bufferSize: 4096
    });
  };

  useEffect(() => {
    // Check if we already have permission to record
    audioinput.checkMicrophonePermission(function (hasPermission: boolean) {
      if (hasPermission) {
        console.log("We already have permission to record.");
      } else {
        // Ask the user for permission to access the microphone
        audioinput.getMicrophonePermission(function (
          hasPermission: boolean,
          message: string
        ) {
          if (hasPermission) {
            console.log("User granted us permission to record.");
          } else {
            console.warn("User denied permission to record.");
          }
        });
      }
    });
  }, []);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Tab 1</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <IonHeader collapse="condense">
          <IonToolbar>
            <IonTitle size="large">Tab 1</IonTitle>
          </IonToolbar>
        </IonHeader>
        <ExploreContainer name="Tab 1 page" />
      </IonContent>
    </IonPage>
  );
};

export default Tab1;

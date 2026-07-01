import { Injectable } from '@angular/core';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class BarcodeScannerService {
  private codeReader = new BrowserMultiFormatReader();

  /**
   * Returns an Observable that emits the first scanned code
   * and completes automatically.
   */
  // Inside BarcodeScannerService
  scan(videoElement: HTMLVideoElement): Observable<string> {
    return new Observable<string>((subscriber) => {
      let controls: any = null;

      // Specifying 'environment' forces the back camera on mobile
      const constraints: MediaStreamConstraints = {
        video: { facingMode: 'environment' },
      };

      this.codeReader
        .decodeFromConstraints(constraints, videoElement, (result, error) => {
          if (result) {
            subscriber.next(result.getText());
            subscriber.complete();
          }
        })
        .then((c) => (controls = c))
        .catch((err) => subscriber.error(err));

      return () => {
        if (controls) controls.stop();
        if (videoElement.srcObject) {
          (videoElement.srcObject as MediaStream)
            .getTracks()
            .forEach((t) => t.stop());
        }
      };
    });
  }
}

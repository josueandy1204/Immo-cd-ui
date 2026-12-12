import { Injectable, inject } from '@angular/core';
import { AlertController, ToastController } from '@ionic/angular';

/** Messages courts (toasts) et confirmations (alertes) de l'application. */
@Injectable({ providedIn: 'root' })
export class Notifier {
  private readonly toasts = inject(ToastController);
  private readonly alerts = inject(AlertController);

  async success(message: string): Promise<void> {
    await this.show(message, 'success', 'checkmark-circle-outline');
  }

  async error(message: string): Promise<void> {
    await this.show(message, 'danger', 'alert-circle-outline');
  }

  async info(message: string): Promise<void> {
    await this.show(message, 'dark', 'information-circle-outline');
  }

  /** Demande une confirmation ; résout true si l'utilisateur confirme. */
  async confirm(header: string, message: string, confirmText = 'Confirmer', destructive = false): Promise<boolean> {
    const alert = await this.alerts.create({
      header,
      message,
      buttons: [
        { text: 'Annuler', role: 'cancel' },
        { text: confirmText, role: 'confirm', cssClass: destructive ? 'alert-danger' : undefined },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    return role === 'confirm';
  }

  /** Demande un texte (motif de rejet, message) ; résout null si l'utilisateur annule. */
  async prompt(header: string, placeholder: string, confirmText: string, required = true): Promise<string | null> {
    const alert = await this.alerts.create({
      header,
      inputs: [{ name: 'value', type: 'textarea', placeholder, attributes: { maxlength: 500 } }],
      buttons: [
        { text: 'Annuler', role: 'cancel' },
        {
          text: confirmText,
          role: 'confirm',
          handler: (data: { value?: string }) => !required || !!data.value?.trim(),
        },
      ],
    });
    await alert.present();
    const { role, data } = await alert.onDidDismiss<{ values: { value?: string } }>();
    return role === 'confirm' ? (data?.values.value?.trim() ?? '') : null;
  }

  private async show(message: string, color: string, icon: string): Promise<void> {
    const toast = await this.toasts.create({ message, color, icon, duration: 3500, position: 'bottom' });
    await toast.present();
  }
}

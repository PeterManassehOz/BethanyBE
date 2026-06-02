import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class BrevoService {
  constructor(private configService: ConfigService) {}

  async sendEmail(to: string, subject: string, htmlContent: string) {
  try {
    const apiKey = this.configService.get<string>('BREVO_API_KEY');

    const response = await axios.post(
      'https://api.brevo.com/v3/smtp/email',
      {
        sender: {
          email: this.configService.get<string>('BREVO_SENDER_EMAIL'),
          name: 'Bethany School',
        },
        to: [{ email: to }],
        subject,
        htmlContent,
      },
      {
        headers: {
          'api-key': apiKey,
          'content-type': 'application/json',
          accept: 'application/json',
        },
      },
    );

    console.log('BREVO SUCCESS:', response.data);

    return response.data;
  } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        console.error('BREVO ERROR:', error.response?.data || error.message);
      } else if (error instanceof Error) {
        console.error('BREVO ERROR:', error.message);
      } else {
        console.error('BREVO ERROR: Unknown error', error);
      }

      throw error;
    }
  }
}
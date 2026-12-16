import { Body, Container, Head, Heading, Hr, Html, Img, Link, Preview, Text } from '@react-email/components'

// Sent through Resend, not Lovable, so it is deliberately not in ./registry.
// Resend replaces this with each recipient's own link.
const UNSUBSCRIBE_URL = '{{{RESEND_UNSUBSCRIBE_URL}}}'

interface NewPostEmailProps {
  title: string
  excerpt?: string
  image?: string
  url: string
}

export const NewPostEmail = ({ title, excerpt, image, url }: NewPostEmailProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{excerpt || 'A new story from Wandering Lens'}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={eyebrow}>LETTERS FROM THE ROAD</Text>
        {image && (
          <Link href={url}>
            <Img src={image} alt={title} width="504" style={cover} />
          </Link>
        )}
        <Heading style={h1}>{title}</Heading>
        {excerpt && <Text style={text}>{excerpt}</Text>}
        <Text style={text}>
          <Link href={url} style={link}>Read the story</Link>
        </Text>
        <Hr style={hr} />
        <Text style={footer}>
          You subscribed to new stories at wanderinglens.in.{' '}
          <Link href={UNSUBSCRIBE_URL} style={footerLink}>Unsubscribe</Link>
        </Text>
      </Container>
    </Body>
  </Html>
)

const main = { backgroundColor: '#ffffff', fontFamily: 'Georgia, "Times New Roman", serif' }
const container = { padding: '32px 28px', maxWidth: '560px' }
const eyebrow = { fontFamily: 'Arial, sans-serif', fontSize: '11px', letterSpacing: '2px', color: '#a5532f', margin: '0 0 16px' }
const cover = { width: '100%', height: 'auto', margin: '0 0 24px' }
const h1 = { fontSize: '32px', fontStyle: 'italic' as const, fontWeight: 400, lineHeight: '1.2', color: '#1c1c1c', margin: '0 0 20px' }
const text = { fontSize: '16px', lineHeight: '1.7', color: '#333333', margin: '0 0 16px' }
const link = { color: '#a5532f', textDecoration: 'underline' }
const hr = { borderColor: '#e6e2da', margin: '28px 0' }
const footer = { fontFamily: 'Arial, sans-serif', fontSize: '12px', lineHeight: '1.6', color: '#6b6b6b' }
const footerLink = { color: '#6b6b6b', textDecoration: 'underline' }

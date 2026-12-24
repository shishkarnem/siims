import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/authApi';

export interface AssetUrlMap {
  logo: string;
  heroAtelier: string;
  casualLook: string;
  eveningLook: string;
  silkDress: string;
  goldBlazer: string;
  parallaxModelBase: string;
  parallaxModelChampagne: string;
  parallaxModelSapphire: string;
  parallaxModelEvening: string;
  parallaxDressChampagne: string;
  parallaxDressSapphire: string;
  parallaxDressEvening: string;
  interiorBase: string;
  interiorChampagne: string;
  interiorSapphire: string;
  interiorEvening: string;
  hallWardrobeBg: string;
  hallBeautyBg: string;
  hallFittingBg: string;
  hallStylistBg: string;
  hallWardrobeFg: string;
  hallBeautyFg: string;
  hallFittingFg: string;
  hallStylistFg: string;
  guideStep1Angles: string;
  guideStep2aWardrobe: string;
  guideStep2bBoutique: string;
  guideStep3AiPick: string;
  guideStep4Collage: string;
  beautyModPhoto: string;
  beautyModHairColor: string;
  beautyModHaircut: string;
  beautyModMakeup: string;
  beautyModCare: string;
  beautyModLight: string;
  beautyModelBase: string;
  beautyHairBeige: string;
  beautyHairHoney: string;
  beautyHairChocolate: string;
  beautyHairChampagne: string;
  beautyHairEspresso: string;
  beautyMakeupDayRose: string;
  beautyMakeupDayPeach: string;
  beautyMakeupEveBerry: string;
  beautyMakeupEveBronze: string;
}

const DEFAULT_ASSETS: AssetUrlMap = {
  logo: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHTGEgIwIcNlo6CmEpZzFBGS5tIQwJAjVoOQoeKxssKzYjAXcYRDIxZxQmECgZHBciIA0cXTxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  heroAtelier:
    'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHTCggIwF0GR8wFGMkBQ9nBExlZiNOfFcpahodDi0sKyM7KEQeAzIxZxQmAyc7GRAgJytqIikIECN3FHYHIHxiCjgIQxoTFBh8aFxdYGpbAWADfCBzGSQXCQhpF1gKHxtbPj9qVWw1RShQQykiEDcYHiYmIw4bERR0Y1IGawR2UgRkckB1Qg.jpg',
  casualLook:
    'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHTCwgIwF0HAVbEicFemp6Nkx8PToRDS86FQ8XPy0sKyMrKEQeAzIxZxQlAxc4dTkJCXULACkcEyNBEHQHUlkQCgN1PyQuUVZ0b1RQYGVbAGN0ByldPwcLdD9oPDIlcwwLUG4IDkY3BDcZWzg5GwMOFhUjJTkmQFlpYlAHaQZwVAtoe0E.jpg',
  eveningLook:
    'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHTCAgIwF0E1wKGiMGRy0GN0x5ZgIXEwhoMS5VPT0sK2kRKEQeAzIxZxQlECMTCzMiPjJiPQ8cEyNBEHQHUlkQCgN1PyQuUVZ0b1RQYGVbAGN0ByldPwcLdD9oPDIlcwwLUG4IDkY3BDcZWzg5GwMOFhUjJTkmQFlpYlAHaQZwVAtoe0E.jpg',
  silkDress:
    'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHTGkgIwF0FFhaE2NUW2B8Pg1_fANKE1c7agknBxssK2kBKEQeAzIxZxQlPxIrFRFdJX0PGQ8cEyNBEHQHUlkQCgN1PyQuUVZ0b1RQYGVbAGN0ByldPwcLdD9oPDIlcwwLUG4IDkY3BDcZWzg5GwMOFhUjJTkmQFlpYlAHaQZwVAtoe0E.jpg',
  goldBlazer:
    'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHTG0gIwF0DkBaKRcjAipWMSliY3INcw8wAjgKfT0sK2k7KEQeAzIxZxQmFnwlGg0SES0gAzkcEyNBEHQHUlkQCgN1PyQuUVZ0b1RQYGVbAGN0ByldPwcLdD9oPDIlcwwLUG4IDkY3BDcZWzg5GwMOFhUjJTkmQFlpYlAHaQZwVAtoe0E.jpg',
  parallaxModelBase:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQm0gIws_FVU8E2JPZxcEczN-OCU7PzUqBAU3cAssK2xkFXcYRDIxZxQnKS0YHwMMEgAoMgJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  parallaxModelChampagne:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQmEgIws_DgYLFx9bRT1CMjRXOAFULBkgHAcJGj0sK28ZFXcYRDIxZxQgKwQ7Hwc4CC0PCCIAayB3JUl_UwNkckF8TWFkUiUEEgIGFSBTc2lbHCAEBy1BciA0IgZVNCIEASswJEIXcg0gTi1mSHVKamNYV3NvVFFpag.png',
  parallaxModelSapphire:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQxogIws_DCAgYQYODm5HAS5CHxshPREoMQMPIxssK28zFXcYRDIxZxQlCDJDGyYGAB0UNyxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  parallaxModelEvening:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQx4gIws_O1oKLgQqYG1FcD50YB9BDAgZZRsvCj0sK28jFXcYRDIxZxQmQTQJPAQPXTASMixpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  parallaxDressChampagne:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHVzwgIxwOMAk4GwoAQGttCxZ5KzMfIRYrBiAxNC0sKyNkUncYRDIxZRQnDRUXHjwSKyotORJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  parallaxDressSapphire:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHVzAgIxwJLSERCSQIUDEHdVdqCCcrIjc7OTgLBgssK2kZUncYRDIxZRQnDXcwLms8VgouAyxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  parallaxDressEvening:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHVzQgIxwIMAcMLGAWRjxyGTUGAxI1IBxhBTlSKj0sK2kzUncYRDIxZRQlGDUWLyc7FABsOxJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  interiorBase:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQxIgIws_PxkmKxxXdDZSNTBjNS4bIzcXJQRWLi0sK24ZFXcYRDIxZxQnOxBObjsFBRwjFDxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  interiorChampagne:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQxYgIws_NCgPCj4sWzdWAywKIjMdFDFoGjApMz0sK24jFXcYRDIxZxQmGj9JNH8gPWgdPixpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  interiorSapphire:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQwogIws_Ll0GAQQodDJdEVQBZSRIfRhvHQsrdhssK25kFXcYRDIxZxQgFRZIYGMjJwFqKxJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  interiorEvening:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQw4gIws_Iz4RAAAEQS5ADwVkKRQPMEsQHwoodz0sK2EZFXcYRDIxZxQgTQovFRMpAScUAx1tayB3JUl_UwNkckF8TWFkUiUEEgIGFSBTc2lbHCAEBy1BciA0IgZVNCIEASswJEIXcg0gTi1mSHVKamNYV3NvVFFpag.png',
  hallWardrobeBg:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQwIgIws_bgcQBigWQBJgASYFaD4zAjciKBkrcj0sK2EzFXcYRDIxZxQlJj0VKiEZVXMDJyxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  hallBeautyBg:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQzwgIws_YkAuGgIoWSlwDA9kASdOdk0HBhknPS0sK2EjFXcYRDIxZxQgJhM3ER86LHJiHBJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  hallFittingBg:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQzAgIwt1GDo-GicRYjRBAgVWCR1OcwMBYQsqIS0sK2FkFXcYRDIxZxQgCgkOKGQ5IysTPAJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  hallStylistBg:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQzQgIwt1HSEQbxlQWThGJRtfByAfCywiEFsccBssK2AZFXcYRDIxZxQnC3wYPh4nHjRoCQJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  hallWardrobeFg:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQyggIwt1ERwyIT0pQx5dP1F9OHkxF0w3JwchaD0sK2AzFXcYRDIxZxQnLiwXDwMDIyA9DBJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  hallBeautyFg:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQywgIwt1FwccGyE6WihefisCFToqHB41IVBTNj0sK2AjFXcYRDIxZxQmEX05ERcrFx01JgJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  hallFittingFg:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQyAgIwt1FQEgGxEYQi9YCjcFAiMQaB51CDctAgssK2BkFXcYRDIxZxQlGCojbyINCggFNDxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  hallStylistFg:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQ2kgIwt1C1k-FxcYARV0NxkCYi4jaBVoOz0BBz0sK3QzFXcYRDIxZxQnMWg2aA0bNhcUXyxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  guideStep1Angles:
    'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHQ20gIxQvEyQAKRwRWmBvMQ1fKXswKVcbYDgCHS0sKzoBOEQeAzIxZxQmCgZMMjkfVjAZPzkcEyNBEHQHUlkQCgN1PyQuUVZ0b1RQYGVbAGN0ByldPwcLdD9oPDIlcwwLUG4IDkY3BDcZWzg5GwMOFhUjJTkmQFlpYlAHaQZwVAtoe0E.jpg',
  guideStep2aWardrobe:
    'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHQ2EgIxQvEQAdATAnYD8YLzcDPR43Jyk2HzwmIy0sKzo7OEQeAzIxZxQgPyoCKxkdEgRiJjkcEyNBEHQHUlkQCgN1PyQuUVZ0b1RQYGVbAGN0ByldPwcLdD9oPDIlcwwLUG4IDkY3BDcZWzg5GwMOFhUjJTkmQFlpYlAHaQZwVAtoe0E.jpg',
  guideStep2bBoutique:
    'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHVxogIxQvFB0cEyJWXz9ZIDJEHj43FQkKGQNcDRssKzorOEQeAzIxZxQnAwc0CwACCydqXR8cEyNBEHQHUlkQCgN1PyQuUVZ0b1RQYGVbAGN0ByldPwcLdD9oPDIlcwwLUG4IDkY3BDcZWzg5GwMOFhUjJTkmQFlpYlAHaQZwVAtoe0E.jpg',
  guideStep3AiPick:
    'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHVx4gIxQvCh0vI2ApXhRxPAJGNxI3DC8UalAPIRssKz0ROEQeAzIxZxQlMCMCbjQOPCwMCB8cEyNBEHQHUlkQCgN1PyQuUVZ0b1RQYGVbAGN0ByldPwcLdD9oPDIlcwwLUG4IDkY3BDcZWzg5GwMOFhUjJTkmQFlpYlAHaQZwVAtoe0E.jpg',
  guideStep4Collage:
    'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHVxIgIxQvCA9aMT4McxpTFBhUJXMUNyIpJVBSKQssKz0BOEQeAzIxZxQmADwCEz8_FXZuPjkcEyNBEHQHUlkQCgN1PyQuUVZ0b1RQYGVbAGN0ByldPwcLdD9oPDIlcwwLUG4IDkY3BDcZWzg5GwMOFhUjJTkmQFlpYlAHaQZwVAtoe0E.jpg',
  beautyModPhoto:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOx4gI1wEDi9cE2AlYh1kL1FBPggBfCwvC1kgID0sK2BlO3cYRDIxaxQnFAc3KQIlCh8cVTxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  beautyModHairColor:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOxIgI1wEOAYqHmU1Qhx2DhtiYglOEQ4sOVAvDQssK3QgO3cYRDIxaxQlPyc_PyEqNHFpVTxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  beautyModHaircut:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOxYgI1wEMgAiFipTfjt-KDh3PB02Mk4UOFgHGi0sK3RlO3cYRDIxaxQgFQQ7HR4xLHNvFQUIayB3JUl_UwNkckF8TWFkUiUEEgIGFSBTc2lbHCAEBy1BciA0IgZVNCIEASswJEIXcg0gTi1mSHVKamNYV3NvVFFpag.png',
  beautyModMakeup:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOwogI1wENBU-FQMlfjtYDzJROHtIAQpuZhs7chssKwYeO3cYRDIxaxQnAAQ7HQVQNHIqOBgcayB3JUl_UwNkckF8TWFkUiUEEgIGFSBTc2lbHCAEBy1BciA0IgZVNCIEASswJEIXcg0gTi1mSHVKamNYV3NvVFFpag.png',
  beautyModCare:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOw4gI1wEKSYkbTRQeT0MJwVTFhkzHA0wNz0nCS0sKwYgO3cYRDIxaxQmCCQWahAkPh8oWyxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  beautyModLight:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOwIgI1wEIx0fLTBaVy0HISt5HwA7Blc_YTkdAy0sKwZlO3cYRDIxaxQmQQIoDzwcCB0wXDxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  beautyModelBase:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOzwgI1wEYgdROhUBbAlZdStnMgcMckIZYhtcERssLC0lI3UoBX8GYQApDBVKFRMpBQ8MMixpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  beautyHairBeige:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOzAgI1wHHT04F2AkfWFRdDhBaCVKLiIRCzIjBi0sKxgwAXcYRDIxaxQlNQtIHDstNDEgQCxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  beautyHairHoney:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOyggI1wHCCUkGwQzdGl-LCJqCS8UJEo0FD4BKi0sKxggAXcYRDIxaxQmQDUyMmoHHgguDDxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  beautyHairChocolate:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOywgI1wHOCkZKSIwWCN3CzACYQIVJx4BKB49IwssKxhlAXcYRDIxaxQlNCY3FCQyU3dpPCxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  beautyHairChampagne:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOyAgI1wHNwErKzAhaTpPdilACTItMkwRDQVVIi0sKxseAXcYRDIxaxQmSiMXCwg6UgIwXgJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  beautyHairEspresso:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGO2kgI1wHLicFbn8rAB5eCRUKFAA-ABMzaxAsKD0sKxswAXcYRDIxaxQlVB0_IWYJFz8sIhJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  beautyMakeupDayRose:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGO20gI1wHa10AMmMtYjBFIyxxCC8vfQ4-ZFE0DhssKxtlAXcYRDIxaxQlKDBMLDteETZsLDxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  beautyMakeupDayPeach:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGO2EgI1wHdz8Qbz0ldTdfI0wCaTE3dDEgKhFJCAssKxowAXcYRDIxaxQmEho-EjYCNS89HDxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  beautyMakeupEveBerry:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOBogI1wGHTsGBhc4ciFcKQRnNDI3FVc9FwcnAy0sKxogAXcYRDIxaxQnPwgUDCRFERYqDyxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  beautyMakeupEveBronze:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOB4gI1wGFAQjFQJXXmxkBS97BB4VCDkXKi8RMxssKxplAXcYRDIxaxQlITQUGiodMz1jNyxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
};

interface AssetsContextValue {
  assets: AssetUrlMap;
  refreshAssets: () => Promise<void>;
}

const AssetsContext = createContext<AssetsContextValue>({
  assets: DEFAULT_ASSETS,
  refreshAssets: async () => {},
});

export function AssetsProvider({ children }: { children: React.ReactNode }) {
  const [assets, setAssets] = useState<AssetUrlMap>(DEFAULT_ASSETS);

  const refreshAssets = useCallback(async () => {
    try {
      const res = await authApi.getAssets();
      if (res?.assets) {
        const a = res.assets;
        setAssets({
          logo: a.logo || DEFAULT_ASSETS.logo,
          heroAtelier: a.heroAtelier || DEFAULT_ASSETS.heroAtelier,
          casualLook: a.casualLook || DEFAULT_ASSETS.casualLook,
          eveningLook: a.eveningLook || DEFAULT_ASSETS.eveningLook,
          silkDress: a.silkDress || DEFAULT_ASSETS.silkDress,
          goldBlazer: a.goldBlazer || DEFAULT_ASSETS.goldBlazer,
          parallaxModelBase: a.parallaxModelBase || DEFAULT_ASSETS.parallaxModelBase,
          parallaxModelChampagne: a.parallaxModelChampagne || DEFAULT_ASSETS.parallaxModelChampagne,
          parallaxModelSapphire: a.parallaxModelSapphire || DEFAULT_ASSETS.parallaxModelSapphire,
          parallaxModelEvening: a.parallaxModelEvening || DEFAULT_ASSETS.parallaxModelEvening,
          parallaxDressChampagne: a.parallaxDressChampagne || DEFAULT_ASSETS.parallaxDressChampagne,
          parallaxDressSapphire: a.parallaxDressSapphire || DEFAULT_ASSETS.parallaxDressSapphire,
          parallaxDressEvening: a.parallaxDressEvening || DEFAULT_ASSETS.parallaxDressEvening,
          interiorBase: a.interiorBase || DEFAULT_ASSETS.interiorBase,
          interiorChampagne: a.interiorChampagne || DEFAULT_ASSETS.interiorChampagne,
          interiorSapphire: a.interiorSapphire || DEFAULT_ASSETS.interiorSapphire,
          interiorEvening: a.interiorEvening || DEFAULT_ASSETS.interiorEvening,
          hallWardrobeBg: a.hallWardrobeBg || DEFAULT_ASSETS.hallWardrobeBg,
          hallBeautyBg: a.hallBeautyBg || DEFAULT_ASSETS.hallBeautyBg,
          hallFittingBg: a.hallFittingBg || DEFAULT_ASSETS.hallFittingBg,
          hallStylistBg: a.hallStylistBg || DEFAULT_ASSETS.hallStylistBg,
          hallWardrobeFg: a.hallWardrobeFg || DEFAULT_ASSETS.hallWardrobeFg,
          hallBeautyFg: a.hallBeautyFg || DEFAULT_ASSETS.hallBeautyFg,
          hallFittingFg: a.hallFittingFg || DEFAULT_ASSETS.hallFittingFg,
          hallStylistFg: a.hallStylistFg || DEFAULT_ASSETS.hallStylistFg,
          guideStep1Angles: a.guideStep1Angles || DEFAULT_ASSETS.guideStep1Angles,
          guideStep2aWardrobe: a.guideStep2aWardrobe || DEFAULT_ASSETS.guideStep2aWardrobe,
          guideStep2bBoutique: a.guideStep2bBoutique || DEFAULT_ASSETS.guideStep2bBoutique,
          guideStep3AiPick: a.guideStep3AiPick || DEFAULT_ASSETS.guideStep3AiPick,
          guideStep4Collage: a.guideStep4Collage || DEFAULT_ASSETS.guideStep4Collage,
          beautyModPhoto: a.beautyModPhoto || DEFAULT_ASSETS.beautyModPhoto,
          beautyModHairColor: a.beautyModHairColor || DEFAULT_ASSETS.beautyModHairColor,
          beautyModHaircut: a.beautyModHaircut || DEFAULT_ASSETS.beautyModHaircut,
          beautyModMakeup: a.beautyModMakeup || DEFAULT_ASSETS.beautyModMakeup,
          beautyModCare: a.beautyModCare || DEFAULT_ASSETS.beautyModCare,
          beautyModLight: a.beautyModLight || DEFAULT_ASSETS.beautyModLight,
          beautyModelBase: a.beautyModelBase || DEFAULT_ASSETS.beautyModelBase,
          beautyHairBeige: a.beautyHairBeige || DEFAULT_ASSETS.beautyHairBeige,
          beautyHairHoney: a.beautyHairHoney || DEFAULT_ASSETS.beautyHairHoney,
          beautyHairChocolate: a.beautyHairChocolate || DEFAULT_ASSETS.beautyHairChocolate,
          beautyHairChampagne: a.beautyHairChampagne || DEFAULT_ASSETS.beautyHairChampagne,
          beautyHairEspresso: a.beautyHairEspresso || DEFAULT_ASSETS.beautyHairEspresso,
          beautyMakeupDayRose: a.beautyMakeupDayRose || DEFAULT_ASSETS.beautyMakeupDayRose,
          beautyMakeupDayPeach: a.beautyMakeupDayPeach || DEFAULT_ASSETS.beautyMakeupDayPeach,
          beautyMakeupEveBerry: a.beautyMakeupEveBerry || DEFAULT_ASSETS.beautyMakeupEveBerry,
          beautyMakeupEveBronze: a.beautyMakeupEveBronze || DEFAULT_ASSETS.beautyMakeupEveBronze,
        });
      }
    } catch {
      // Keep current cloud URL map when offline
    }
  }, []);

  useEffect(() => {
    void refreshAssets();
  }, [refreshAssets]);

  return <AssetsContext.Provider value={{ assets, refreshAssets }}>{children}</AssetsContext.Provider>;
}

export function useAssets(): AssetsContextValue {
  return useContext(AssetsContext);
}

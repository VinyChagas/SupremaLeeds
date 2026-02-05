import React, { useState, useEffect, useRef, memo, useCallback, useMemo } from 'react';
import { StyleSheet, View, Text, Image, ActivityIndicator, StatusBar, TextInput, TouchableOpacity, Modal, Platform, Dimensions } from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import * as KeepAwake from 'expo-keep-awake';
import * as ScreenOrientation from 'expo-screen-orientation';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import { Ionicons, FontAwesome } from '@expo/vector-icons';

// Componente memo para evitar re-render do GIF
const MemoizedImage = memo(({ uri, style, resizeMode }) => {
  return <Image source={{ uri }} style={style} resizeMode={resizeMode} />;
});

// Regex patterns constantes para evitar recriação
const VIDEO_PATTERN = /\.(mp4|webm|ogg)$/i;
const GIF_PATTERN = /\.gif$/i;

export default function App() {
  const [tvData, setTvData] = useState(null);
  const [content, setContent] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [codigoConexao, setCodigoConexao] = useState('');
  const [showSetup, setShowSetup] = useState(false);
  const [inputCodigo, setInputCodigo] = useState('');
  const [newsData, setNewsData] = useState([]);
  const [currentNewsIndex, setCurrentNewsIndex] = useState(0);
  const [dateTime, setDateTime] = useState(new Date());
  const [dimensions, setDimensions] = useState(Dimensions.get('window'));
  const [downloadProgress, setDownloadProgress] = useState(null);
  const [cachedContent, setCachedContent] = useState({});
  const videoRef = useRef(null);
  const pingIntervalRef = useRef(null);

  // Detecta se é web ou nativo - memoizado
  const isWeb = useMemo(() => Platform.OS === 'web', []);
  
  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setDimensions(window);
    });
    return () => subscription?.remove();
  }, []);
  
  useEffect(() => {
    KeepAwake.activateKeepAwakeAsync();
    return () => KeepAwake.deactivateKeepAwake();
  }, []);

  // 🔥 CARREGAR CACHE PRIMEIRO (OFFLINE FIRST) - Otimizado com leituras paralelas
  useEffect(() => {
    const loadCacheFirst = async () => {
      try {
        // Leitura paralela de todos os caches
        const [cached, cachedNews, files, savedTV] = await Promise.all([
          AsyncStorage.getItem('content_cache'),
          AsyncStorage.getItem('news_cache'),
          AsyncStorage.getItem('cached_files'),
          AsyncStorage.getItem('tv_data_cache')
        ]);

        if (cached) {
          setContent(JSON.parse(cached));
          console.log('💾 Conteúdo carregado do cache offline');
        }
        if (cachedNews) {
          setNewsData(JSON.parse(cachedNews));
          console.log('💾 Notícias carregadas do cache offline');
        }
        if (files) {
          const parsedFiles = JSON.parse(files);
          setCachedContent(parsedFiles);
          console.log('💾 Arquivos em cache:', Object.keys(parsedFiles).length);
        }
        if (savedTV) {
          setTvData(JSON.parse(savedTV));
          console.log('💾 Dados da TV carregados do cache');
        }
      } catch (e) {
        console.error('⚠️ Erro ao carregar cache:', e);
      }
    };
    loadCacheFirst();
  }, []);

  useEffect(() => {
    const checkCodigo = async () => {
      try {
        const saved = await AsyncStorage.getItem('codigo_conexao');
        console.log('📱 Código salvo:', saved);
        if (saved && saved.trim() !== '') {
          setCodigoConexao(saved);
          setLoading(true);
          await loadTVData(saved);
        } else {
          setShowSetup(true);
          setLoading(false);
        }
      } catch (e) {
        console.error('❌ Erro ao verificar código:', e);
        setLoading(false);
      }
    };
    checkCodigo();

    // Refresh automático a cada 10 minutos
    const refreshInterval = setInterval(async () => {
      try {
        const saved = await AsyncStorage.getItem('codigo_conexao');
        if (saved && saved.trim() !== '') {
          console.log('🔄 Atualizando conteúdo automaticamente...');
          await loadTVData(saved);
        }
      } catch (e) {
        console.error('Erro no refresh automático:', e);
      }
    }, 10 * 60 * 1000); // 10 minutos

    return () => {
      clearInterval(refreshInterval);
      // Limpar intervalo de ping se existir
      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current);
      }
    };
  }, [loadTVData]);

  const loadTVData = useCallback(async (codigo) => {
    try {
      console.log('🔍 Carregando TV com código:', codigo);
      
      // Timeout de 10 segundos para evitar travamento
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      
      const r = await fetch(`https://expotv-backend.fly.dev/tvs/${codigo}/status`, {
        method: 'POST',
        headers: {
          'accept': 'application/json'
        },
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      
      if (r.ok === false) throw new Error('TV não encontrada');
      const data = await r.json();
      console.log('✅ TV carregada - dados completos:', data);
      console.log('📺 Template:', data.template);
      console.log('🔑 Código:', data.codigo_conexao || data.codigo);
      console.log('🏢 Condominio ID:', data.condominio_id);
      console.log('🔄 Cache Version:', data.cache_version);
      
      setTvData(data);
      await AsyncStorage.setItem('tv_data_cache', JSON.stringify(data));
      
      // Carrega conteúdo e notícias em paralelo e aguarda
      await Promise.all([loadContent(data), loadNews(data)]).catch(e => 
        console.error('⚠️ Erro ao carregar conteúdo/notícias:', e)
      );
      
      console.log('✅ Conteúdo carregado, exibindo app');
      startPingInterval(data);
      setLoading(false);
      setShowSetup(false);
    } catch (e) {
      console.error('❌ Erro ao carregar TV:', e);
      const msg = e.name === 'AbortError' ? 'Timeout: Verifique sua conexão' : 'Código inválido ou erro na conexão';
      
      // Se tem cache, continua funcionando offline
      const cached = await AsyncStorage.getItem('content_cache');
      if (cached) {
        console.log('🟢 Usando modo offline com cache');
        setLoading(false);
        setShowSetup(false);
        return;
      }
      
      alert(msg);
      setLoading(false);
      setShowSetup(true);
    }
  }, [loadContent, loadNews, startPingInterval]);

  const loadContent = useCallback(async (tv) => {
    try {
      const codigo = tv.codigo_conexao || tv.codigo || codigoConexao;
      if (!codigo || codigo.trim() === '') return;
      
      const newVersion = tv.cache_version || 0;
      const savedVersion = Number(await AsyncStorage.getItem('content_version') || '0');
      
      // 🔥 VERSÃO IGUAL? NÃO BAIXA NADA!
      if (savedVersion === newVersion && savedVersion !== 0) {
        console.log('✅ Conteúdo já atualizado (versão', newVersion, '), usando cache offline');
        return;
      }
      
      console.log('🔄 Nova versão detectada:', savedVersion, '→', newVersion);
      console.log('📦 Baixando conteúdo atualizado...');
      
      // Timeout de 8 segundos
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      
      const r = await fetch(`https://expotv-backend.fly.dev/app/tv/${codigo}/content`, {
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      
      const data = await r.json();
      console.log('📦 Conteúdo recebido:', data.content?.length, 'itens');
      if (data.content && data.content.length > 0) {
        // Template 1: remover notícias (vão pra barra inferior)
        // Template 2: manter notícias intercaladas (fullscreen)
        let finalContent = data.content;
        if (tv.template === 'Template 1') {
          const contentSemNoticias = data.content.filter(item => item.type !== 'noticia');
          const qtdNoticias = data.content.length - contentSemNoticias.length;
          console.log(`🚫 Template 1: ${qtdNoticias} notícias removidas da tela principal`);
          console.log(`✅ ${contentSemNoticias.length} itens vão aparecer (avisos + anúncios)`);
          finalContent = contentSemNoticias;
        } else {
          const qtdNoticias = data.content.filter(item => item.type === 'noticia').length;
          console.log(`✅ Template 2: ${data.content.length} itens (${qtdNoticias} notícias incluídas)`);
        }
        
        setContent(finalContent);
        setCurrentIndex(0);
        
        // 🔥 Salvar no cache ANTES de baixar
        await AsyncStorage.setItem('content_cache', JSON.stringify(finalContent));
        await AsyncStorage.setItem('content_version', String(newVersion));
        console.log('💾 Cache atualizado para versão', newVersion);
        
        // Baixar todas as mídias em cache (em background)
        downloadAllMedia(finalContent); // Não aguarda para não bloquear
      } else {
        console.log('⚠️ Nenhum conteúdo retornado pela API');
      }
    } catch (e) {
      console.error('❌ Erro ao carregar conteúdo:', e);
    }
  }, [codigoConexao, downloadAllMedia]);
  
  const downloadAllMedia = useCallback(async (contentList) => {
    if (isWeb) {
      console.log('🌐 Web: usando cache do navegador');
      return; // No web usa cache do navegador
    }
    
    console.log('⬇️ Iniciando download de mídias...');
    
    // 🔥 REUTILIZA cache existente
    setCachedContent(prevCache => {
      const cache = { ...(prevCache || {}) };
      
      // Processar downloads em background sem bloquear
      (async () => {
        const newCache = { ...cache };
        
        for (let i = 0; i < contentList.length; i++) {
          const item = contentList[i];
          const url = item.data?.archive_url;
          
          if (!url) continue;
          
          // 🔥 JÁ ESTÁ NO CACHE? PULA!
          if (newCache[url]) {
            console.log('💾 Já em cache:', url.substring(0, 50));
            continue;
          }
          
          try {
            setDownloadProgress(`Baixando ${i + 1}/${contentList.length}...`);
            
            // Criar nome de arquivo único baseado na URL
            const fileName = url.split('/').pop().split('?')[0];
            const fileUri = `${FileSystem.documentDirectory}${fileName}`;
            
            // Verificar se arquivo existe fisicamente
            const fileInfo = await FileSystem.getInfoAsync(fileUri);
            if (fileInfo.exists) {
              console.log('✅ Arquivo existe:', fileName);
              newCache[url] = fileUri;
              continue;
            }
            
            // Baixar arquivo
            console.log('⬇️ Baixando:', fileName);
            const downloadResult = await FileSystem.downloadAsync(url, fileUri);
            
            if (downloadResult.status === 200) {
              console.log('✅ Download concluído:', fileName);
              newCache[url] = fileUri;
            }
          } catch (e) {
            console.error('❌ Erro ao baixar:', url, e);
          }
        }
        
        // Atualizar estado uma vez ao final com todos os downloads
        setCachedContent(newCache);
        
        // 🔥 SALVAR CACHE DE ARQUIVOS
        AsyncStorage.setItem('cached_files', JSON.stringify(newCache)).catch(e => 
          console.error('Erro ao salvar cache:', e)
        );
        setDownloadProgress(null);
        console.log('✅ Cache completo! Total:', Object.keys(newCache).length, 'arquivos');
      })();
      
      return cache; // Retorna cache inicial enquanto processa em background
    });
  }, [isWeb]);

  const downloadNewsImages = useCallback(async (newsList) => {
    if (isWeb) return;
    
    console.log('⬇️ Baixando imagens das notícias...');
    
    setCachedContent(prevCache => {
      const cache = { ...(prevCache || {}) };
      
      // Processar downloads em background
      (async () => {
        const newCache = { ...cache };
        
        for (const news of newsList) {
          const url = news.urlToImage;
          if (!url || newCache[url]) continue;
          
          try {
            const fileName = `news_${url.split('/').pop().split('?')[0]}`;
            const fileUri = `${FileSystem.documentDirectory}${fileName}`;
            
            const fileInfo = await FileSystem.getInfoAsync(fileUri);
            if (fileInfo.exists) {
              newCache[url] = fileUri;
              continue;
            }
            
            await FileSystem.downloadAsync(url, fileUri);
            newCache[url] = fileUri;
            console.log('✅ Imagem da notícia baixada:', fileName);
          } catch (e) {
            console.warn('⚠️ Erro ao baixar imagem:', url);
          }
        }
        
        setCachedContent(newCache);
        AsyncStorage.setItem('cached_files', JSON.stringify(newCache)).catch(e => 
          console.error('Erro ao salvar cache:', e)
        );
        console.log('✅ Imagens das notícias em cache');
      })();
      
      return cache;
    });
  }, [isWeb]);

  const loadNews = useCallback(async (tv) => {
    try {
      if (!tv.condominio_id || tv.condominio_id.toString().trim() === '') return;
      
      console.log('📰 Carregando notícias para condomínio:', tv.condominio_id);
      
      // Timeout de 8 segundos
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      
      const r = await fetch(`https://expotv-backend.fly.dev/app/content/${tv.condominio_id}?status=Ativo&include_news=true&news_limit=10`, {
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      
      const data = await r.json();
      if (data.news && data.news.length > 0) {
        const shuffled = [...data.news].sort(() => Math.random() - 0.5);
        
        // 🔥 GERAR HASH DAS NOTÍCIAS para detectar mudanças
        const newsHash = JSON.stringify(shuffled.map(n => n.title + n.publishedAt).sort()).substring(0, 50);
        const savedNewsHash = await AsyncStorage.getItem('news_hash');
        
        // 🔥 HASH IGUAL? NÃO ATUALIZA!
        if (savedNewsHash === newsHash) {
          console.log('🟢 Notícias não mudaram, usando cache');
          return;
        }
        
        console.log('🔄 Notícias atualizadas');
        setNewsData(shuffled);
        
        // 🔥 SALVAR notícias no cache
        await AsyncStorage.setItem('news_cache', JSON.stringify(shuffled));
        await AsyncStorage.setItem('news_hash', newsHash);
        console.log('💾 Notícias salvas no cache');
        
        // 🔥 BAIXAR imagens das notícias em background (só Android)
        if (!isWeb) {
          downloadNewsImages(shuffled);
        }
      }
    } catch (e) {
      console.error('⚠️ Erro ao carregar notícias:', e);
    }
  }, [isWeb, downloadNewsImages]);

  const startPingInterval = useCallback((tv) => {
    // Limpar intervalo anterior se existir
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
    }
    
    const ping = async () => {
      const codigo = tv.codigo_conexao || tv.codigo || codigoConexao;
      if (codigo && codigo.trim() !== '') {
        try {
          await fetch(`https://expotv-backend.fly.dev/tvs/${codigo}/ping`, { method: 'POST' });
        } catch (e) {
          console.error('Erro no ping:', e);
        }
      }
    };
    
    ping(); // Executa imediatamente
    pingIntervalRef.current = setInterval(ping, 600000); // 10 minutos
  }, [codigoConexao]);

  const handleSave = useCallback(async () => {
    if (inputCodigo.trim() === '') return alert('Digite um código válido');
    try {
      await AsyncStorage.setItem('codigo_conexao', inputCodigo.trim());
      setCodigoConexao(inputCodigo.trim());
      setLoading(true);
      await loadTVData(inputCodigo.trim());
    } catch (e) {
      alert('Erro ao salvar');
    }
  }, [inputCodigo, loadTVData]);

  useEffect(() => { const i = setInterval(() => setDateTime(new Date()), 1000); return () => clearInterval(i); }, []);
  
  // 🔥 Alternar notícias a cada 10 segundos
  useEffect(() => { 
    if (newsData.length === 0) return; 
    const i = setInterval(() => {
      setCurrentNewsIndex(p => {
        const next = (p + 1) % newsData.length;
        console.log('📰 Alternando notícia:', next + 1, '/', newsData.length);
        return next;
      });
    }, 10000); 
    return () => clearInterval(i); 
  }, [newsData]);
  
  useEffect(() => { 
    if (content.length === 0) return;
    const d = content[currentIndex]?.data?.duracao_exibicao || 10000;
    const t = setTimeout(() => {
      setCurrentIndex(p => (p + 1) % content.length);
    }, d);
    return () => clearTimeout(t);
  }, [currentIndex, content]);

  // Memoizar item atual e cálculos relacionados
  const currentItem = useMemo(() => {
    if (content.length === 0) return null;
    return content[currentIndex];
  }, [content, currentIndex]);

  const renderContent = useCallback(() => {
    if (content.length === 0) {
      console.log('⚠️ NENHUM CONTEÚDO - Array vazio:', content);
      console.log('📊 tvData:', tvData);
      console.log('🔑 Código conexão:', codigoConexao);
      return <View style={styles.emptyContent}><Text style={styles.emptyText}>Nenhum conteúdo disponível</Text></View>;
    }
    const item = currentItem;
    console.log('🎬 Renderizando item:', currentIndex + 1, '/', content.length, '- Tipo:', item.type, '- Template:', tvData?.template);
    const url = item.data?.archive_url;
    
    // Usa URL do cache se disponível (Android), senão usa URL original
    const finalUrl = isWeb ? url : (cachedContent[url] || url);
    if (cachedContent[url]) {
      console.log('💾 Usando cache local:', finalUrl);
    }
    
    const isVideo = url?.match(VIDEO_PATTERN);
    const isGif = url?.match(GIF_PATTERN);
    
    // Template 2: quando item é notícia, mostrar fullscreen COM ALTERNÂNCIA
    if (tvData?.template === 'Template 2' && item.type === 'noticia') {
      try {
        console.log('🔍 Template 2 - Iniciando render notícia');
        console.log('🔍 newsData.length:', newsData?.length);
        console.log('🔍 currentNewsIndex:', currentNewsIndex);
        
        // Se tem newsData, usa o índice rotativo. Senão, usa item.data como fallback
        const news = (newsData && newsData.length > 0) 
          ? newsData[currentNewsIndex % newsData.length]
          : item.data;
        
        console.log('🔍 news existe?', !!news);
        
        // Se não tem notícia, não renderiza
        if (!news) {
          console.log('⚠️ Nenhuma notícia disponível');
          return null;
        }
        // Usa imagem do cache se disponível - COM PROTEÇÃO
        const newsImageUrl = news.urlToImage;
        const cachedNewsImage = isWeb 
          ? newsImageUrl 
          : ((cachedContent && cachedContent[newsImageUrl]) || newsImageUrl);
        
        console.log('🔍 Renderizando View...');
        
        return (
          <View style={styles.newsFullscreen}>
            {newsImageUrl && (
              <Image 
                source={{ uri: cachedNewsImage }}
                style={styles.newsFullscreenImage} 
                resizeMode="cover"
                onError={(e) => console.log('❌ Erro ao carregar imagem:', e.nativeEvent.error)}
              />
            )}
            <View style={styles.newsFullscreenContent}>
              <View style={styles.newsFullscreenHeader}>
                <Text style={styles.newsFullscreenIcon}>📰</Text>
                <Text style={styles.newsFullscreenTitle}>{news.title || ''}</Text>
              </View>
              {news.description && (
                <Text style={styles.newsFullscreenDescription}>{news.description}</Text>
              )}
              {news.publishedAt && (
                <Text style={styles.newsFullscreenDate}>
                  {new Date(news.publishedAt).toLocaleString('pt-BR')}
                </Text>
              )}
            </View>
          </View>
        );
      } catch (error) {
        console.error('❌ ERRO NO RENDER TEMPLATE 2:', error);
        return null;
      }
    }

    // GIF usa Image com otimizações
    if (isGif) {
      console.log('🎞️ Renderizando GIF:', finalUrl);
      if (isWeb) {
        // No web usa img HTML5 nativo
        return <img src={finalUrl} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', backgroundColor: '#000' }} alt="GIF" />;
      }
      // No Android, usa Image otimizado
      return (
        <Image
          source={{ uri: finalUrl }}
          style={styles.media}
          resizeMode="cover"
          fadeDuration={0}
        />
      );
    }
    
    if (isVideo) {
      console.log('🎬 Renderizando vídeo:', finalUrl);
      // Sempre usa video HTML5 no web (muito mais rápido)
      if (isWeb) {
        return (
          <video 
            key={finalUrl}
            src={finalUrl} 
            style={{ 
              position: 'absolute', 
              top: 0, 
              left: 0, 
              width: '100%', 
              height: '100%', 
              objectFit: 'cover',
              backgroundColor: '#000'
            }}
            autoPlay 
            loop 
            muted 
            playsInline
            preload="auto"
          />
        );
      }
      // Android usa expo-av otimizado
      return (
        <Video 
          key={finalUrl}
          ref={videoRef} 
          source={{ uri: finalUrl }} 
          style={styles.media} 
          resizeMode={ResizeMode.COVER} 
          shouldPlay
          isLooping
          isMuted
          useNativeControls={false}
          progressUpdateIntervalMillis={1000}
          rate={1.0}
          volume={0}
          onPlaybackStatusUpdate={(status) => {
            if (status.isLoaded && status.didJustFinish) {
              videoRef.current?.replayAsync().catch(() => {});
            }
          }}
          onError={(e) => console.log('Erro no vídeo:', e)}
        />
      );
    }
    
    if (finalUrl) {
      if (isWeb) {
        // Imagem HTML5 nativa no web
        return <img src={finalUrl} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', backgroundColor: '#000' }} alt="Conteúdo" />;
      }
      return <MemoizedImage uri={finalUrl} style={styles.media} resizeMode="cover" />;
    }
    if (item.data?.mensagem) return <View style={styles.textContent}><Text style={styles.textContentTitle}>{item.data.nome || 'Aviso'}</Text><Text style={styles.textContentMessage}>{item.data.mensagem}</Text></View>;
    return null;
  }, [content, currentItem, currentIndex, tvData, newsData, currentNewsIndex, cachedContent, isWeb, codigoConexao]);

  // Memoizar formatação de data/hora
  const formattedTime = useMemo(() => dateTime.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), [dateTime]);
  const formattedDate = useMemo(() => {
    const day = dateTime.getDate();
    const month = dateTime.toLocaleDateString('pt-BR', { month: 'long' });
    return `${day} ${month}`;
  }, [dateTime]);

  const renderNews = useCallback(() => {
    if (tvData?.template !== 'Template 1' || newsData.length === 0) return null;
    const news = newsData[currentNewsIndex];
    
    // Usa imagem do cache se disponível
    const newsImageUrl = news.urlToImage;
    const cachedNewsImage = isWeb ? newsImageUrl : (cachedContent[newsImageUrl] || newsImageUrl);
    
    return (
      <View style={styles.newsBarContainer}>
        {newsImageUrl && <Image source={{ uri: cachedNewsImage }} style={styles.newsImage} resizeMode="cover" />}
        <View style={styles.newsTextContainer}>
          <Text style={styles.newsTitle} numberOfLines={2}>📰 {news.title}</Text>
          {news.description && <Text style={styles.newsDescription} numberOfLines={2}>{news.description}</Text>}
        </View>
      </View>
    );
  }, [tvData, newsData, currentNewsIndex, cachedContent, isWeb]);

  const renderInfoBar = useCallback(() => (
    <>
      <View style={styles.infoLeft}>
        <Text style={styles.infoTime}>{formattedTime}</Text>
        <Text style={styles.infoDate}>{formattedDate}</Text>
      </View>
      <View style={styles.infoCenter}>
        <View style={styles.infoItem}><Text style={styles.infoIcon}>☁️</Text><Text style={styles.infoValue}>22.8</Text><Text style={styles.infoUnit}>°C</Text></View>
        <View style={styles.infoItem}><Text style={styles.infoCurrency}>🇺🇸</Text><Text style={styles.infoValue}>5,40</Text><Text style={styles.infoUnit}>BRL</Text></View>
        <View style={styles.infoItem}><Text style={styles.infoCurrency}>🇪🇺</Text><Text style={styles.infoValue}>6,32</Text><Text style={styles.infoUnit}>BRL</Text></View>
        <View style={styles.infoItem}><View style={styles.bitcoinIcon}><Text style={styles.bitcoinText}>₿</Text></View><Text style={styles.infoValue}>639.430</Text></View>
      </View>
      <View style={styles.infoRight}>
        <Image source={require('./assets/logo.png')} style={styles.logoImage} resizeMode="cover" />
        <View style={styles.socialInfo}>
          <Text style={styles.infoSocial}>@expohq</Text>
          <Text style={styles.infoSocial}>(12) 98259-4781</Text>
        </View>
      </View>
    </>
  ), [formattedTime, formattedDate]);

  if (loading) return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#fff" />
      <Text style={styles.loadingText}>{downloadProgress || 'Conectando ao servidor...'}</Text>
      <Text style={styles.loadingSubtext}>Aguarde alguns segundos</Text>
    </View>
  );

  // Memoizar cálculos de template e rotação
  const isT2 = useMemo(() => tvData?.template === 'Template 2', [tvData?.template]);
  
  // Estilos de rotação - apenas para Android - memoizado
  const rotationStyle = useMemo(() => {
    if (Platform.OS !== 'android') return {};
    return {
      position: 'absolute',
      width: dimensions.height,
      height: dimensions.width,
      top: 0,
      left: 0,
      transform: [
        { translateX: (dimensions.width - dimensions.height) / 2 },
        { translateY: (dimensions.height - dimensions.width) / 2 },
        { rotate: '90deg' },
      ],
    };
  }, [dimensions.width, dimensions.height]);
  
  return (
    <View style={styles.wrapper}>
      <StatusBar hidden />
      <Modal visible={showSetup} transparent animationType="fade">
        <View style={[styles.modalOverlay, rotationStyle]}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>🔐 EXPO TV</Text>
            <Text style={styles.modalSubtitle}>Código de conexão</Text>
            <TextInput style={styles.modalInput} value={inputCodigo} onChangeText={setInputCodigo} placeholder="Código" placeholderTextColor="#999" autoCapitalize="none" />
            <TouchableOpacity style={styles.modalButton} onPress={handleSave}><Text style={styles.modalButtonText}>Conectar</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
      <View style={[styles.container, rotationStyle]}>
        <View style={styles.infoBar}>
          {renderInfoBar()}
        </View>
        <View style={[styles.contentArea, isT2 && styles.contentAreaFullscreen]}>
          {renderContent()}
        </View>
        {!isT2 && (
          <View style={styles.newsBar}>
            {renderNews()}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { 
    flex: 1,
    backgroundColor: '#000',
  },
  container: {
    flex: 1,
    backgroundColor: '#fff',
    flexDirection: 'column',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  loadingContainer: { flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#fff', marginTop: 20, fontSize: 18 },
  loadingSubtext: { color: '#999', marginTop: 10, fontSize: 14 },
  modalContent: { backgroundColor: '#fff', padding: 40, borderRadius: 15, width: '80%', maxWidth: 500 },
  modalTitle: { fontSize: 32, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' },
  modalSubtitle: { fontSize: 18, color: '#666', marginBottom: 30, textAlign: 'center' },
  modalInput: { borderWidth: 2, borderColor: '#ddd', borderRadius: 8, padding: 15, fontSize: 20, marginBottom: 20, textAlign: 'center' },
  modalButton: { backgroundColor: '#000', padding: 15, borderRadius: 8, alignItems: 'center' },
  modalButtonText: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  
  // FLEXBOX - contentArea com proporções corretas
  // Após rotação: usa porcentagens fixas
  contentArea: { 
    height: '75%',
    backgroundColor: '#000',
    overflow: 'hidden',
    position: 'relative',
  },
  contentAreaFullscreen: {
    height: '95%',
  },
  
  // Elementos dentro do content ocupam 100% (cover = preenche tudo, pode cortar bordas)
  media: { 
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
    objectFit: 'cover', // Preenche tudo, pode distorcer/cortar um pouco
    position: 'absolute',
    top: 0,
    left: 0,
  },
  emptyContent: { 
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    justifyContent: 'center', 
    alignItems: 'center', 
    backgroundColor: '#000',
  },
  emptyText: { color: '#fff', fontSize: 24 },
  textContent: { 
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    justifyContent: 'center', 
    alignItems: 'center', 
    padding: 60, 
    backgroundColor: '#1a1a1a',
  },
  textContentTitle: { 
    color: '#fff', 
    fontSize: 48, 
    fontWeight: 'bold', 
    textAlign: 'center', 
    marginBottom: 30, 
    textTransform: 'uppercase', 
    letterSpacing: 3 
  },
  textContentMessage: { 
    color: '#f0f0f0', 
    fontSize: 28, 
    textAlign: 'justify', 
    lineHeight: 40 
  },
  
  // News bar - só Template 1
  newsBar: { 
    height: '20%',
    backgroundColor: '#000', 
    padding: 25,
    flexShrink: 0,
  },
  newsBarContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#000',
    borderRadius: 15,
    padding: 20,
    gap: 25,
  },
  newsImage: { 
    width: 180, 
    height: 180, 
    borderRadius: 12, 
    objectFit: 'cover',
  },
  newsTextContainer: { 
    flex: 1,
    justifyContent: 'center',
  },
  newsTitle: { 
    color: '#fff', 
    fontSize: 28, 
    fontWeight: 'bold', 
    marginBottom: 12, 
    lineHeight: 36,
    letterSpacing: 0.5,
  },
  newsDescription: { 
    color: '#ddd', 
    fontSize: 20, 
    fontWeight: '400', 
    lineHeight: 28,
    opacity: 0.95,
  },
  
  // News fullscreen - Template 2
  newsFullscreen: { 
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    backgroundColor: '#000000', 
    flexDirection: 'row',
  },
  newsFullscreenImage: { 
    width: '45%', 
    height: '100%',
  },
  newsFullscreenContent: { 
    width: '55%',
    justifyContent: 'center', 
    paddingHorizontal: 70,
    paddingVertical: 50,
    backgroundColor: '#000000',
  },
  newsFullscreenHeader: { 
    flexDirection: 'column',
    marginBottom: 30,
  },
  newsFullscreenIcon: { 
    fontSize: 50, 
    marginBottom: 15,
  },
  newsFullscreenTitle: { 
    fontSize: 28, 
    fontWeight: '700', 
    color: '#ffffff', 
    lineHeight: 38,
    letterSpacing: 0.3,
    marginBottom: 0,
  },
  newsFullscreenDescription: { 
    fontSize: 20, 
    lineHeight: 32, 
    color: '#cccccc', 
    marginBottom: 20,
    textAlign: 'left',
    fontWeight: '300',
  },
  newsFullscreenDate: { 
    fontSize: 16, 
    color: '#666',
    fontStyle: 'italic',
  },
  
  // Info bar - 5% da altura
  infoBar: { 
    height: '5%',
    backgroundColor: '#fff', 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: 10,
    flexShrink: 0,
  },
  infoLeft: { alignItems: 'center' },
  infoCenter: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 15 },
  infoTime: { fontSize: 32, fontWeight: 'bold', color: '#000', margin: 0 },
  infoDate: { fontSize: 14, fontWeight: '600', color: '#000' },
  infoItem: { flexDirection: 'row', alignItems: 'center' },
  infoIcon: { fontSize: 22, marginRight: 2 },
  infoCurrency: { fontSize: 22, marginRight: 3 },
  infoValue: { fontSize: 16, fontWeight: '600', color: '#000' },
  infoUnit: { fontSize: 16, fontWeight: '600', color: '#000', marginLeft: 2 },
  bitcoinIcon: { backgroundColor: '#f7931a', borderRadius: 12, width: 24, height: 24, alignItems: 'center', justifyContent: 'center', marginRight: 2 },
  bitcoinText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  infoRight: { flexDirection: 'row', alignItems: 'center', gap: 15 },
  logoImage: { 
    height: 45, 
    width: 45, 
    borderRadius: 22.5,
    objectFit: 'cover',
  },
  socialInfo: { flexDirection: 'column', gap: 6 },
  socialRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  infoSocial: { fontSize: 13, fontWeight: '600', color: '#000' },
});